import type { Company, TargetCompany } from "./company";
import { withoutBlockedJobAds } from "./company-directory";
import type { BlockedCompanyFilter, CompanyDirectory } from "./company-directory";
import { identifyContactPerson, preferredColdContactsFirst } from "./contact";
import type { FoundColdContact, IdentifiedContactPerson } from "./contact";
import type { ContactTracking } from "./contact-tracking";
import { dailyRunStatusOf, localRunDate } from "./daily-run";
import type { DailyRunResult, DailyRunStatus, ScheduledDailyRunOutcome } from "./daily-run";
import { hasPassedClosingDate, isDuplicateJobAd, keptAndMergedVersions } from "./job-ad";
import type { FoundJobAd, JobAd, StoredJobAd } from "./job-ad";
import type { Agent, Clock, JobAdSource, Storage } from "./ports";
import type { Profiles } from "./profiles";
import { suppressionMarkersOf } from "./suppression";

const maximumNewContactsPerDailyRun = 10;
const maximumNewContactsWaiting = 30;
const daysBetweenColdContactSearches = 30;
const maximumCareerPagesPerDailyRun = 5;
const millisecondsPerDay = 24 * 60 * 60 * 1000;

export type DailyRunner = {
  runDaily(): Promise<DailyRunResult>;
  runDailyIfDue(): Promise<ScheduledDailyRunOutcome>;
  dailyRunStatus(): DailyRunStatus;
};

export type DailyRunnerDependencies = {
  jobAdSources: JobAdSource[];
  agent: Agent;
  clock: Clock;
  storage: Storage;
  companies: CompanyDirectory;
  profiles: Profiles;
  contacts: ContactTracking;
};

type ContactCandidate = {
  jobAd: JobAd;
  namedPersons: IdentifiedContactPerson[];
};

function isDueForColdContactSearch(company: Company, now: Date): boolean {
  if (company.coldContactsSearchedAt === null) return true;
  const elapsed = now.getTime() - new Date(company.coldContactsSearchedAt).getTime();
  return elapsed >= daysBetweenColdContactSearches * millisecondsPerDay;
}

function oneCandidatePerJobAd(candidates: ContactCandidate[]): ContactCandidate[] {
  const byJobAd = new Map<number, ContactCandidate>();
  for (const candidate of candidates) {
    const earlier = byJobAd.get(candidate.jobAd.id);
    const persons = [...(earlier?.namedPersons ?? []), ...candidate.namedPersons];
    const uniquePersons = persons.filter(
      (person, index) => persons.findIndex((other) => other.identityKey === person.identityKey) === index,
    );
    byJobAd.set(candidate.jobAd.id, { jobAd: candidate.jobAd, namedPersons: uniquePersons });
  }
  return [...byJobAd.values()];
}

export function createDailyRunner(dependencies: DailyRunnerDependencies): DailyRunner {
  const { jobAdSources, agent, clock, storage, companies, profiles, contacts } = dependencies;

  async function seedTargetCompaniesOnce(): Promise<void> {
    if (companies.hasSeededCompanies()) return;
    const found = await agent.findTargetCompanies(profiles.targetProfile());
    found.forEach((company) => companies.addFoundCompany(company, "seed"));
  }

  function careerPagesDueForReading(): TargetCompany[] {
    const ranking = profiles.ranking();
    return companies
      .targetCompanies()
      .sort(
        (first, second) =>
          (first.careerPageReadAt ?? "").localeCompare(second.careerPageReadAt ?? "") ||
          ranking.compareCompanies(first, second),
      )
      .slice(0, maximumCareerPagesPerDailyRun);
  }

  async function findJobAdsInAllSources(blocked: BlockedCompanyFilter, seenAt: string): Promise<FoundJobAd[]> {
    const targetProfile = profiles.targetProfile();
    const careerPagesToRead = careerPagesDueForReading();
    const found: FoundJobAd[] = [];
    for (const source of jobAdSources) {
      found.push(...(await source.findJobAds(targetProfile, careerPagesToRead)));
    }
    storage.markCareerPagesRead(
      careerPagesToRead.map((company) => company.id),
      seenAt,
    );
    return withoutBlockedJobAds(found, blocked);
  }

  function openVersionOf(saved: StoredJobAd): StoredJobAd | null {
    const kept = saved.mergedInto === null ? saved : storage.findJobAd(saved.mergedInto);
    return kept === null || kept.closedAt !== null ? null : kept;
  }

  function mergeDuplicateJobAd(saved: StoredJobAd): StoredJobAd {
    const twin = storage.listOpenJobAds().find((other) => other.id !== saved.id && isDuplicateJobAd(other, saved));
    if (twin === undefined) return saved;
    const [kept, merged] = keptAndMergedVersions(twin, saved);
    storage.mergeJobAd(merged.id, kept.id);
    return kept;
  }

  function saveJobAd(foundJobAd: FoundJobAd, seenAt: string): JobAd | null {
    const saved = storage.saveFoundJobAd(foundJobAd, seenAt);
    const open = openVersionOf(saved);
    if (open === null) return null;
    return open.id === saved.id ? mergeDuplicateJobAd(saved) : open;
  }

  function isSuppressedAt(person: IdentifiedContactPerson, employerName: string): boolean {
    return storage.isSuppressed(suppressionMarkersOf(person, [employerName]));
  }

  function identifiedPersonsOf(jobAd: FoundJobAd): IdentifiedContactPerson[] {
    return jobAd.contactPersons
      .map((person) => identifyContactPerson(person, jobAd.employerName))
      .filter((person) => person !== null);
  }

  async function removedJobAds(unseen: StoredJobAd[]): Promise<JobAd[]> {
    const removed: JobAd[] = [];
    for (const source of jobAdSources) {
      const fromSource = unseen.filter((jobAd) => jobAd.source === source.name);
      if (fromSource.length > 0) removed.push(...(await source.findRemovedJobAds(fromSource)));
    }
    return removed;
  }

  async function closeEndedJobAds(seenAt: string): Promise<void> {
    const now = clock.now();
    const open = storage.listOpenJobAds();
    const pastClosingDate = open.filter((jobAd) => hasPassedClosingDate(jobAd, now));
    const unseen = open.filter((jobAd) => jobAd.lastSeenAt !== seenAt && !hasPassedClosingDate(jobAd, now));
    const removed = await removedJobAds(unseen);
    storage.closeJobAds(
      [...pastClosingDate, ...removed].map((jobAd) => jobAd.id),
      seenAt,
    );
  }

  function saveJobAdAndLinkKnownContacts(foundJobAd: FoundJobAd, seenAt: string): ContactCandidate | null {
    companies.addFoundCompany(
      { name: foundJobAd.employerName, location: foundJobAd.location, remote: foundJobAd.remote },
      "job-ad",
    );
    const jobAd = saveJobAd(foundJobAd, seenAt);
    if (jobAd === null) return null;
    const namedPersons = identifiedPersonsOf(foundJobAd)
      .filter((person) => !isSuppressedAt(person, jobAd.employerName))
      .filter((person) => !storage.linkKnownContact(person.identityKey, jobAd.id));
    return { jobAd, namedPersons };
  }

  function contactCandidates(namedCandidates: ContactCandidate[], blocked: BlockedCompanyFilter): ContactCandidate[] {
    const withNamedPersons = oneCandidatePerJobAd(namedCandidates).filter(
      (candidate) => candidate.namedPersons.length > 0,
    );
    const namedJobAdIds = new Set(withNamedPersons.map((candidate) => candidate.jobAd.id));
    const awaitingSearch = withoutBlockedJobAds(storage.listOrphanAdsAwaitingContactSearch(), blocked)
      .filter((jobAd) => !namedJobAdIds.has(jobAd.id))
      .map((jobAd) => ({ jobAd, namedPersons: [] }));
    const ranking = profiles.ranking();
    return [...withNamedPersons, ...awaitingSearch].sort((first, second) =>
      ranking.compareJobAds(first.jobAd, second.jobAd),
    );
  }

  function roomForNewContacts(): number {
    return storage.countContactsWithStatus("New") > maximumNewContactsWaiting ? 0 : maximumNewContactsPerDailyRun;
  }

  async function addNamedContacts(candidate: ContactCandidate, room: number, foundAt: string): Promise<number> {
    const persons = candidate.namedPersons.slice(0, room);
    for (const person of persons) {
      const profile = await agent.researchContact(person, candidate.jobAd);
      storage.saveNewAdContact({ ...person, ...profile }, candidate.jobAd.employerName, candidate.jobAd.id, foundAt);
    }
    return persons.length;
  }

  async function searchForContact(jobAd: JobAd, foundAt: string): Promise<number> {
    const found = await agent.findContact(jobAd);
    storage.markContactSearched(jobAd.id, foundAt);
    const person = found && identifyContactPerson(found, jobAd.employerName);
    if (!found || !person || isSuppressedAt(person, jobAd.employerName)) return 0;
    if (storage.linkKnownContact(person.identityKey, jobAd.id)) return 0;
    storage.saveNewAdContact(
      { ...person, linkedInUrl: found.linkedInUrl, research: found.research },
      jobAd.employerName,
      jobAd.id,
      foundAt,
    );
    return 1;
  }

  async function addNewAdContacts(candidates: ContactCandidate[], room: number, foundAt: string): Promise<number> {
    let added = 0;
    for (const candidate of candidates) {
      if (added >= room) break;
      added +=
        candidate.namedPersons.length > 0
          ? await addNamedContacts(candidate, room - added, foundAt)
          : await searchForContact(candidate.jobAd, foundAt);
    }
    return added;
  }

  function companiesDueForColdContactSearch(): TargetCompany[] {
    const now = clock.now();
    return companies
      .targetCompanies()
      .filter((company) => isDueForColdContactSearch(company, now))
      .sort(profiles.ranking().compareCompanies);
  }

  function firstNewColdContact(found: FoundColdContact[], companyName: string) {
    for (const candidate of [...found].sort(preferredColdContactsFirst)) {
      const person = identifyContactPerson(candidate, companyName);
      if (person === null || isSuppressedAt(person, companyName) || storage.isKnownContact(person.identityKey)) {
        continue;
      }
      return { ...person, linkedInUrl: candidate.linkedInUrl, research: candidate.research };
    }
    return null;
  }

  async function searchForColdContact(company: TargetCompany, foundAt: string): Promise<number> {
    const found = await agent.findColdContacts(company);
    companies.markColdContactsSearched(company.id, foundAt);
    const coldContact = firstNewColdContact(found, company.name);
    if (coldContact === null) return 0;
    storage.saveNewColdContact(coldContact, company.name, foundAt);
    return 1;
  }

  async function addNewColdContacts(room: number, foundAt: string): Promise<number> {
    let added = 0;
    for (const company of companiesDueForColdContactSearch()) {
      if (added >= room) break;
      added += await searchForColdContact(company, foundAt);
    }
    return added;
  }

  async function searchAndSave(): Promise<DailyRunResult> {
    contacts.applyRetention();
    contacts.enterDueFollowUps();
    await seedTargetCompaniesOnce();
    const blocked = companies.blockedFilter();
    const seenAt = clock.now().toISOString();
    const foundJobAds = await findJobAdsInAllSources(blocked, seenAt);
    const namedCandidates = foundJobAds
      .map((jobAd) => saveJobAdAndLinkKnownContacts(jobAd, seenAt))
      .filter((candidate) => candidate !== null);
    await closeEndedJobAds(seenAt);
    const openJobAdIds = new Set(storage.listOpenJobAds().map((jobAd) => jobAd.id));
    const openCandidates = namedCandidates.filter((candidate) => openJobAdIds.has(candidate.jobAd.id));
    const room = roomForNewContacts();
    const adContactsAdded = await addNewAdContacts(contactCandidates(openCandidates, blocked), room, seenAt);
    const coldContactsAdded = await addNewColdContacts(room - adContactsAdded, seenAt);
    return { jobAdsFound: foundJobAds.length, contactsAdded: adContactsAdded + coldContactsAdded };
  }

  async function performDailyRun(runDate: string): Promise<DailyRunResult> {
    try {
      const result = await searchAndSave();
      storage.endDailyRun(runDate, {
        state: "finished",
        finishedAt: clock.now().toISOString(),
        jobAdsFound: result.jobAdsFound,
        contactsAdded: result.contactsAdded,
      });
      return result;
    } catch (error) {
      storage.endDailyRun(runDate, { state: "failed", finishedAt: clock.now().toISOString() });
      throw error;
    }
  }

  return {
    runDaily() {
      const startedAt = clock.now();
      const runDate = localRunDate(startedAt);
      storage.restartDailyRun(runDate, startedAt.toISOString());
      return performDailyRun(runDate);
    },

    async runDailyIfDue() {
      const startedAt = clock.now();
      const runDate = localRunDate(startedAt);
      if (!storage.claimDailyRun(runDate, startedAt.toISOString())) {
        return { ran: false };
      }
      return { ran: true, ...(await performDailyRun(runDate)) };
    },

    dailyRunStatus() {
      const now = clock.now();
      return dailyRunStatusOf(storage.findDailyRun(localRunDate(now)), now);
    },
  };
}
