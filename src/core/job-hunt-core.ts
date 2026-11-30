import { identifyContactPerson } from "./contact";
import type { AdContact, IdentifiedContactPerson } from "./contact";
import type { FoundJobAd, JobAd, OrphanAd } from "./job-ad";
import type { Agent, Clock, JobAdSource, Storage } from "./ports";
import { createRanking } from "./ranking";
import type { TargetProfile } from "./target-profile";

const maximumNewContactsPerDailyRun = 10;
const maximumNewContactsWaiting = 30;

export type JobHuntCoreDependencies = {
  jobAdSources: JobAdSource[];
  agent: Agent;
  clock: Clock;
  storage: Storage;
  targetProfile: TargetProfile;
};

export type DailyRunResult = {
  jobAdsFound: number;
  contactsAdded: number;
};

export type JobHuntCore = {
  runDaily(): Promise<DailyRunResult>;
  orphanAds(): OrphanAd[];
  adContacts(): AdContact[];
};

type ContactCandidate = {
  jobAd: JobAd;
  namedPersons: IdentifiedContactPerson[];
};

export function createJobHuntCore(dependencies: JobHuntCoreDependencies): JobHuntCore {
  const { jobAdSources, agent, clock, storage, targetProfile } = dependencies;
  const ranking = createRanking(targetProfile);

  async function findJobAdsInAllSources(): Promise<FoundJobAd[]> {
    const found: FoundJobAd[] = [];
    for (const source of jobAdSources) {
      found.push(...(await source.findJobAds(targetProfile)));
    }
    return found;
  }

  function identifiedPersonsOf(jobAd: FoundJobAd): IdentifiedContactPerson[] {
    return jobAd.contactPersons
      .map((person) => identifyContactPerson(person, jobAd.employerName))
      .filter((person) => person !== null);
  }

  function saveJobAdAndLinkKnownContacts(foundJobAd: FoundJobAd, seenAt: string): ContactCandidate {
    const jobAd = storage.saveFoundJobAd(foundJobAd, seenAt);
    const namedPersons = identifiedPersonsOf(foundJobAd).filter(
      (person) => !storage.linkKnownContact(person.identityKey, jobAd.id),
    );
    return { jobAd, namedPersons };
  }

  function contactCandidates(namedCandidates: ContactCandidate[]): ContactCandidate[] {
    const withNamedPersons = namedCandidates.filter((candidate) => candidate.namedPersons.length > 0);
    const namedJobAdIds = new Set(withNamedPersons.map((candidate) => candidate.jobAd.id));
    const awaitingSearch = storage
      .listOrphanAdsAwaitingContactSearch()
      .filter((jobAd) => !namedJobAdIds.has(jobAd.id))
      .map((jobAd) => ({ jobAd, namedPersons: [] }));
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
      storage.saveNewAdContact({ ...person, ...profile }, candidate.jobAd.id, foundAt);
    }
    return persons.length;
  }

  async function searchForContact(jobAd: JobAd, foundAt: string): Promise<number> {
    const found = await agent.findContact(jobAd);
    storage.markContactSearched(jobAd.id, foundAt);
    const person = found && identifyContactPerson(found, jobAd.employerName);
    if (!found || !person) return 0;
    if (storage.linkKnownContact(person.identityKey, jobAd.id)) return 0;
    storage.saveNewAdContact(
      { ...person, linkedInUrl: found.linkedInUrl, research: found.research },
      jobAd.id,
      foundAt,
    );
    return 1;
  }

  async function addNewContacts(candidates: ContactCandidate[], foundAt: string): Promise<number> {
    const room = roomForNewContacts();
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

  return {
    async runDaily() {
      const foundJobAds = await findJobAdsInAllSources();
      const seenAt = clock.now().toISOString();
      const namedCandidates = foundJobAds.map((jobAd) => saveJobAdAndLinkKnownContacts(jobAd, seenAt));
      const contactsAdded = await addNewContacts(contactCandidates(namedCandidates), seenAt);
      return { jobAdsFound: foundJobAds.length, contactsAdded };
    },

    orphanAds() {
      return storage.listOrphanAds().sort(ranking.compareJobAds);
    },

    adContacts() {
      return storage
        .listAdContacts()
        .map((contact) => ({ ...contact, jobAds: contact.jobAds.sort(ranking.compareJobAds) }))
        .sort(ranking.compareAdContacts);
    },
  };
}
