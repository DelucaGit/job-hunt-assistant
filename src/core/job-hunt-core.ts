import type { AboutMe } from "./about-me";
import type { BlockedCompany, Company, FoundCompany, TargetCompany } from "./company";
import { createCompanyDirectory } from "./company-directory";
import type { BlockedCompanyFilter } from "./company-directory";
import { identifyContactPerson, preferredColdContactsFirst } from "./contact";
import type {
  AdContact,
  ColdContact,
  Contact,
  FoundColdContact,
  HistoryContact,
  IdentifiedContactPerson,
} from "./contact";
import { assertStatusChangeAllowed, belongsInTabs, dueFollowUpReason, statusChangesFor } from "./contact-status";
import { dailyRunStatusOf, localRunDate } from "./daily-run";
import type { DailyRunResult, DailyRunStatus, ScheduledDailyRunOutcome } from "./daily-run";
import { hasPassedClosingDate, isDuplicateJobAd, keptAndMergedVersions } from "./job-ad";
import type { FoundJobAd, JobAd, OrphanAd, StoredJobAd } from "./job-ad";
import type { Agent, Clock, JobAdSource, MessageWriter, Storage } from "./ports";
import { createRanking } from "./ranking";
import { chooseMessageLanguage, draftChannelFor, hasSubject, maximumLengthOf } from "./message-draft";
import type {
  Channel,
  DraftRewrite,
  DraftRewriteRequest,
  FinalMessage,
  MessageDraft,
  MessageDraftRequest,
  MessageLanguage,
  SentMessage,
  WrittenMessage,
} from "./message-draft";
import { chooseVoiceExamples, recentSentMessagesForVoice } from "./voice";
import {
  unansweredContactCutoff,
  unansweredContactStatuses,
  untouchedContactStatuses,
  untouchedNewContactCutoff,
} from "./retention";
import { suppressionMarkersOf } from "./suppression";
import type { TargetProfile } from "./target-profile";

const maximumNewContactsPerDailyRun = 10;
const maximumNewContactsWaiting = 30;
const daysBetweenColdContactSearches = 30;
const maximumCareerPagesPerDailyRun = 5;
const millisecondsPerDay = 24 * 60 * 60 * 1000;

export type ProfileSeed = {
  targetProfile: TargetProfile;
  aboutMe: AboutMe;
};

export type JobHuntCoreDependencies = {
  jobAdSources: JobAdSource[];
  agent: Agent;
  messageWriter: MessageWriter;
  clock: Clock;
  storage: Storage;
  seed: ProfileSeed;
};

export type JobHuntCore = {
  runDaily(): Promise<DailyRunResult>;
  runDailyIfDue(): Promise<ScheduledDailyRunOutcome>;
  dailyRunStatus(): DailyRunStatus;
  orphanAds(): OrphanAd[];
  adContacts(): AdContact[];
  coldContacts(): ColdContact[];
  contactHistory(): HistoryContact[];
  markContacted(contactId: number): void;
  markAccepted(contactId: number): Promise<MessageDraft>;
  markReplied(contactId: number): void;
  dismiss(contactId: number): void;
  erase(contactId: number): void;
  generateMessageDraft(contactId: number): Promise<MessageDraft>;
  rewriteMessageDraft(contactId: number, rewrite: DraftRewrite): Promise<MessageDraft>;
  messageDraft(contactId: number): MessageDraft | null;
  markSent(contactId: number, finalMessage: FinalMessage): void;
  sentMessages(contactId: number): SentMessage[];
  pastedProfile(contactId: number): string | null;
  savePastedProfile(contactId: number, text: string): void;
  targetProfile(): TargetProfile;
  editTargetProfile(targetProfile: TargetProfile): void;
  aboutMe(): AboutMe;
  editAboutMe(aboutMe: AboutMe): void;
  targetCompanies(): TargetCompany[];
  blockedCompanies(): BlockedCompany[];
  addTargetCompany(company: FoundCompany): void;
  removeTargetCompany(companyId: number): void;
  blockCompany(companyName: string): void;
  unblockCompany(companyId: number): void;
};

type DraftChoice = {
  channel: Channel;
  language: MessageLanguage;
  rewrite?: DraftRewriteRequest;
};

type ContactCandidate = {
  jobAd: JobAd;
  namedPersons: IdentifiedContactPerson[];
};

type ContactWithJobAds = Contact & { jobAds: JobAd[] };

function seedProfileOnFirstRun(storage: Storage, seed: ProfileSeed): void {
  if (storage.loadTargetProfile() === null) {
    storage.saveTargetProfile(seed.targetProfile);
  }
  if (storage.loadAboutMe() === null) {
    storage.saveAboutMe(seed.aboutMe);
  }
}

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

function withoutBlockedCompanies<Visible extends ContactWithJobAds>(
  contacts: Visible[],
  blocked: BlockedCompanyFilter,
): Visible[] {
  return contacts
    .filter((contact) => !blocked.isBlocked(contact.companyName))
    .map((contact) => ({ ...contact, jobAds: contact.jobAds.filter((jobAd) => !blocked.isBlocked(jobAd.employerName)) }));
}

export function createJobHuntCore(dependencies: JobHuntCoreDependencies): JobHuntCore {
  const { jobAdSources, agent, messageWriter, clock, storage, seed } = dependencies;
  const companies = createCompanyDirectory(storage);
  seedProfileOnFirstRun(storage, seed);

  function currentTargetProfile(): TargetProfile {
    return storage.loadTargetProfile() ?? seed.targetProfile;
  }

  function currentAboutMe(): AboutMe {
    return storage.loadAboutMe() ?? seed.aboutMe;
  }

  function currentRanking() {
    return createRanking(currentTargetProfile());
  }

  async function seedTargetCompaniesOnce(): Promise<void> {
    if (companies.hasSeededCompanies()) return;
    const found = await agent.findTargetCompanies(currentTargetProfile());
    found.forEach((company) => companies.addFoundCompany(company, "seed"));
  }

  function careerPagesDueForReading(): TargetCompany[] {
    const ranking = currentRanking();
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
    const targetProfile = currentTargetProfile();
    const careerPagesToRead = careerPagesDueForReading();
    const found: FoundJobAd[] = [];
    for (const source of jobAdSources) {
      found.push(...(await source.findJobAds(targetProfile, careerPagesToRead)));
    }
    storage.markCareerPagesRead(
      careerPagesToRead.map((company) => company.id),
      seenAt,
    );
    return found.filter((jobAd) => !blocked.isBlocked(jobAd.employerName));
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
    const awaitingSearch = storage
      .listOrphanAdsAwaitingContactSearch()
      .filter((jobAd) => !namedJobAdIds.has(jobAd.id) && !blocked.isBlocked(jobAd.employerName))
      .map((jobAd) => ({ jobAd, namedPersons: [] }));
    const ranking = currentRanking();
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

  function enterDueFollowUps(): void {
    const now = clock.now();
    for (const contact of storage.listAllContacts()) {
      const reason = dueFollowUpReason(contact, now);
      if (reason !== null) storage.moveContactToFollowUp(contact.id, reason);
    }
  }

  function companiesDueForColdContactSearch(): TargetCompany[] {
    const now = clock.now();
    return companies
      .targetCompanies()
      .filter((company) => isDueForColdContactSearch(company, now))
      .sort(currentRanking().compareCompanies);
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

  function applyRetention(): void {
    const now = clock.now();
    storage
      .listContactsLastActiveBefore(untouchedContactStatuses, untouchedNewContactCutoff(now))
      .forEach(removeAndSuppress);
    storage
      .listContactsLastActiveBefore(unansweredContactStatuses, unansweredContactCutoff(now))
      .forEach((contact) => storage.deleteContactResearchAndPastedProfile(contact.id));
  }

  async function searchAndSave(): Promise<DailyRunResult> {
    applyRetention();
    enterDueFollowUps();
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
      });
      return result;
    } catch (error) {
      storage.endDailyRun(runDate, { state: "failed", finishedAt: clock.now().toISOString() });
      throw error;
    }
  }

  function existingContact(contactId: number): HistoryContact {
    const contact = storage.findContact(contactId);
    if (contact === null) throw new Error(`Contact ${contactId} does not exist.`);
    return contact;
  }

  function recordActivity(contactId: number): void {
    storage.recordContactActivity(contactId, clock.now().toISOString());
  }

  function changeStatus(contactId: number, status: "Contacted" | "Replied"): void {
    assertStatusChangeAllowed(existingContact(contactId).status, status);
    storage.setContactStatus(contactId, status, clock.now().toISOString());
    recordActivity(contactId);
  }

  function removeAndSuppress(contact: HistoryContact): void {
    const employerNames = [contact.companyName, ...contact.jobAds.map((jobAd) => jobAd.employerName)];
    storage.deleteContactAndSuppress(contact.id, suppressionMarkersOf(contact, employerNames));
  }

  function visibleContacts(): HistoryContact[] {
    return withoutBlockedCompanies(storage.listAllContacts(), companies.blockedFilter());
  }

  function draftChannelOf(contact: HistoryContact): Channel {
    const channel = draftChannelFor(contact);
    if (channel === null) throw new Error(`No Message Draft can be written for Contact ${contact.id} now.`);
    return channel;
  }

  function draftChoiceByRule(contact: HistoryContact, pastedProfile: string | null): DraftChoice {
    return {
      channel: draftChannelOf(contact),
      language: chooseMessageLanguage(contact.jobAds, pastedProfile),
    };
  }

  function draftChoiceForRewrite(contactId: number, rewrite: DraftRewrite): DraftChoice {
    const draft = existingMessageDraft(contactId);
    const instruction = rewrite.instruction?.trim() || null;
    return {
      channel: rewrite.channel ?? draft.channel,
      language: rewrite.language ?? draft.language,
      rewrite: { currentDraft: rewrite.currentDraft, instruction },
    };
  }

  async function writeWithinLength(request: MessageDraftRequest): Promise<WrittenMessage> {
    const fits = (written: WrittenMessage) =>
      request.maximumLength === undefined || written.body.length <= request.maximumLength;
    const first = await messageWriter.writeMessage(request);
    if (fits(first)) return first;
    const second = await messageWriter.writeMessage(request);
    if (fits(second)) return second;
    throw new Error(`The ${request.channel} is longer than ${request.maximumLength} characters.`);
  }

  async function writeMessageDraft(
    contact: HistoryContact,
    pastedProfile: string | null,
    choice: DraftChoice,
  ): Promise<MessageDraft> {
    const { channel, language, rewrite } = choice;
    const written = await writeWithinLength({
      channel,
      language,
      aboutMe: currentAboutMe(),
      targetProfile: currentTargetProfile(),
      contact: { name: contact.name, title: contact.title, email: contact.email, phone: contact.phone },
      jobAds: contact.jobAds,
      contactResearch: contact.research,
      pastedProfile: pastedProfile ?? undefined,
      voiceExamples: chooseVoiceExamples(storage.listRecentSentMessages(recentSentMessagesForVoice)),
      rewrite,
      maximumLength: maximumLengthOf(channel),
      earlierMessagesToContact: storage
        .listSentMessages(contact.id)
        .map(({ channel, subject, body, sentAt }) => ({ channel, subject, body, sentAt })),
    });
    const subject = hasSubject(channel) ? written.subject : "";
    return { subject, body: written.body, contactId: contact.id, channel, language, generatedAt: clock.now().toISOString() };
  }

  async function writeAndSaveMessageDraft(
    contact: HistoryContact,
    pastedProfile: string | null,
    choice: DraftChoice,
  ): Promise<MessageDraft> {
    const draft = await writeMessageDraft(contact, pastedProfile, choice);
    storage.saveMessageDraft(draft);
    recordActivity(contact.id);
    return draft;
  }

  function generateAndSaveDraft(contact: HistoryContact): Promise<MessageDraft> {
    const pastedProfile = storage.findPastedProfile(contact.id);
    return writeAndSaveMessageDraft(contact, pastedProfile, draftChoiceByRule(contact, pastedProfile));
  }

  function statusAfterSending(contact: HistoryContact): "Contacted" | "Accepted" {
    if (contact.status === "Accepted") return "Accepted";
    assertStatusChangeAllowed(contact.status, "Contacted");
    return "Contacted";
  }

  function existingMessageDraft(contactId: number): MessageDraft {
    const draft = storage.findMessageDraft(contactId);
    if (draft === null) throw new Error(`Contact ${contactId} has no Message Draft.`);
    return draft;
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

    orphanAds() {
      const blocked = companies.blockedFilter();
      return storage
        .listOrphanAds()
        .filter((jobAd) => !blocked.isBlocked(jobAd.employerName))
        .sort(currentRanking().compareJobAds);
    },

    adContacts() {
      enterDueFollowUps();
      const ranking = currentRanking();
      return withoutBlockedCompanies(storage.listAdContacts(), companies.blockedFilter())
        .filter((contact) => belongsInTabs(contact.status) && contact.jobAds.length > 0)
        .map((contact) => ({ ...contact, jobAds: contact.jobAds.sort(ranking.compareJobAds) }))
        .sort(ranking.compareAdContacts);
    },

    coldContacts() {
      enterDueFollowUps();
      const ranking = currentRanking();
      return visibleContacts()
        .filter((contact) => contact.jobAds.length === 0 && belongsInTabs(contact.status))
        .map(({ jobAds: _noJobAds, ...contact }) => contact)
        .sort((first, second) =>
          ranking.compareCompanies(
            companies.whereaboutsOf(first.companyName),
            companies.whereaboutsOf(second.companyName),
          ),
        );
    },

    contactHistory() {
      enterDueFollowUps();
      return visibleContacts().filter((contact) => !belongsInTabs(contact.status));
    },

    markContacted(contactId) {
      changeStatus(contactId, "Contacted");
    },

    async markAccepted(contactId) {
      const contact = existingContact(contactId);
      if (!statusChangesFor(contact).includes("Accepted")) {
        throw new Error(`Contact ${contactId} has no pending connection request to accept.`);
      }
      storage.markContactAccepted(contactId, clock.now().toISOString());
      recordActivity(contactId);
      return generateAndSaveDraft(existingContact(contactId));
    },

    markReplied(contactId) {
      changeStatus(contactId, "Replied");
    },

    dismiss(contactId) {
      const contact = existingContact(contactId);
      assertStatusChangeAllowed(contact.status, "Dismissed");
      removeAndSuppress(contact);
    },

    erase(contactId) {
      removeAndSuppress(existingContact(contactId));
    },

    generateMessageDraft(contactId) {
      return generateAndSaveDraft(existingContact(contactId));
    },

    rewriteMessageDraft(contactId, rewrite) {
      const contact = existingContact(contactId);
      const choice = draftChoiceForRewrite(contactId, rewrite);
      return writeAndSaveMessageDraft(contact, storage.findPastedProfile(contactId), choice);
    },

    messageDraft(contactId) {
      return storage.findMessageDraft(contactId);
    },

    markSent(contactId, finalMessage) {
      const newStatus = statusAfterSending(existingContact(contactId));
      const draft = existingMessageDraft(contactId);
      storage.recordSentMessage(
        {
          contactId,
          channel: draft.channel,
          language: draft.language,
          subject: finalMessage.subject,
          body: finalMessage.body,
          draftBody: draft.body,
          sentAt: clock.now().toISOString(),
        },
        newStatus,
      );
      recordActivity(contactId);
    },

    sentMessages(contactId) {
      return storage.listSentMessages(contactId);
    },

    pastedProfile(contactId) {
      return storage.findPastedProfile(contactId);
    },

    savePastedProfile(contactId, text) {
      existingContact(contactId);
      const trimmed = text.trim();
      if (trimmed === "") storage.deletePastedProfile(contactId);
      else storage.savePastedProfile(contactId, trimmed, clock.now().toISOString());
      recordActivity(contactId);
    },

    targetProfile: currentTargetProfile,

    editTargetProfile(targetProfile) {
      storage.saveTargetProfile(targetProfile);
    },

    aboutMe: currentAboutMe,

    editAboutMe(aboutMe) {
      storage.saveAboutMe(aboutMe);
    },

    targetCompanies() {
      return companies.targetCompanies().sort(currentRanking().compareCompanies);
    },

    blockedCompanies: companies.blockedCompanies,

    addTargetCompany: companies.makeTarget,

    removeTargetCompany: companies.remove,

    blockCompany: companies.block,

    unblockCompany: companies.remove,
  };
}
