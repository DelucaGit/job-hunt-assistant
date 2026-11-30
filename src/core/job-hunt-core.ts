import type { AboutMe } from "./about-me";
import { identifyContactPerson } from "./contact";
import type { AdContact, HistoryContact, IdentifiedContactPerson } from "./contact";
import { assertStatusChangeAllowed, belongsInTabs, dueFollowUpReason, statusChangesFor } from "./contact-status";
import { dailyRunStatusOf, localRunDate } from "./daily-run";
import type { DailyRunResult, DailyRunStatus, ScheduledDailyRunOutcome } from "./daily-run";
import type { FoundJobAd, JobAd, OrphanAd } from "./job-ad";
import type { Agent, Clock, JobAdSource, MessageWriter, Storage } from "./ports";
import { createRanking } from "./ranking";
import { chooseMessageLanguage, draftChannelFor, hasSubject, maximumLengthOf } from "./message-draft";
import type { Channel, FinalMessage, MessageDraft, MessageDraftRequest, SentMessage, WrittenMessage } from "./message-draft";
import { suppressionMarkersOf } from "./suppression";
import type { TargetProfile } from "./target-profile";

const maximumNewContactsPerDailyRun = 10;
const maximumNewContactsWaiting = 30;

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
  contactHistory(): HistoryContact[];
  markContacted(contactId: number): void;
  markAccepted(contactId: number): Promise<MessageDraft>;
  markReplied(contactId: number): void;
  dismiss(contactId: number): void;
  erase(contactId: number): void;
  generateMessageDraft(contactId: number): Promise<MessageDraft>;
  messageDraft(contactId: number): MessageDraft | null;
  markSent(contactId: number, finalMessage: FinalMessage): void;
  sentMessages(contactId: number): SentMessage[];
  targetProfile(): TargetProfile;
  editTargetProfile(targetProfile: TargetProfile): void;
  aboutMe(): AboutMe;
  editAboutMe(aboutMe: AboutMe): void;
};

type ContactCandidate = {
  jobAd: JobAd;
  namedPersons: IdentifiedContactPerson[];
};

function seedProfileOnFirstRun(storage: Storage, seed: ProfileSeed): void {
  if (storage.loadTargetProfile() === null) {
    storage.saveTargetProfile(seed.targetProfile);
  }
  if (storage.loadAboutMe() === null) {
    storage.saveAboutMe(seed.aboutMe);
  }
}

export function createJobHuntCore(dependencies: JobHuntCoreDependencies): JobHuntCore {
  const { jobAdSources, agent, messageWriter, clock, storage, seed } = dependencies;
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

  async function findJobAdsInAllSources(): Promise<FoundJobAd[]> {
    const targetProfile = currentTargetProfile();
    const found: FoundJobAd[] = [];
    for (const source of jobAdSources) {
      found.push(...(await source.findJobAds(targetProfile)));
    }
    return found;
  }

  function isSuppressedAt(person: IdentifiedContactPerson, employerName: string): boolean {
    return storage.isSuppressed(suppressionMarkersOf(person, [employerName]));
  }

  function identifiedPersonsOf(jobAd: FoundJobAd): IdentifiedContactPerson[] {
    return jobAd.contactPersons
      .map((person) => identifyContactPerson(person, jobAd.employerName))
      .filter((person) => person !== null);
  }

  function saveJobAdAndLinkKnownContacts(foundJobAd: FoundJobAd, seenAt: string): ContactCandidate {
    const jobAd = storage.saveFoundJobAd(foundJobAd, seenAt);
    const namedPersons = identifiedPersonsOf(foundJobAd)
      .filter((person) => !isSuppressedAt(person, jobAd.employerName))
      .filter((person) => !storage.linkKnownContact(person.identityKey, jobAd.id));
    return { jobAd, namedPersons };
  }

  function contactCandidates(namedCandidates: ContactCandidate[]): ContactCandidate[] {
    const withNamedPersons = namedCandidates.filter((candidate) => candidate.namedPersons.length > 0);
    const namedJobAdIds = new Set(withNamedPersons.map((candidate) => candidate.jobAd.id));
    const awaitingSearch = storage
      .listOrphanAdsAwaitingContactSearch()
      .filter((jobAd) => !namedJobAdIds.has(jobAd.id))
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
      storage.saveNewAdContact({ ...person, ...profile }, candidate.jobAd.id, foundAt);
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

  function enterDueFollowUps(): void {
    const now = clock.now();
    for (const contact of storage.listAllContacts()) {
      const reason = dueFollowUpReason(contact, now);
      if (reason !== null) storage.moveContactToFollowUp(contact.id, reason);
    }
  }

  async function searchAndSave(): Promise<DailyRunResult> {
    enterDueFollowUps();
    const foundJobAds = await findJobAdsInAllSources();
    const seenAt = clock.now().toISOString();
    const namedCandidates = foundJobAds.map((jobAd) => saveJobAdAndLinkKnownContacts(jobAd, seenAt));
    const contactsAdded = await addNewContacts(contactCandidates(namedCandidates), seenAt);
    return { jobAdsFound: foundJobAds.length, contactsAdded };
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

  function changeStatus(contactId: number, status: "Contacted" | "Replied"): void {
    assertStatusChangeAllowed(existingContact(contactId).status, status);
    storage.setContactStatus(contactId, status, clock.now().toISOString());
  }

  function removeAndSuppress(contact: HistoryContact): void {
    const employerNames = contact.jobAds.map((jobAd) => jobAd.employerName);
    storage.deleteContactAndSuppress(contact.id, suppressionMarkersOf(contact, employerNames));
  }

  function draftChannelOf(contact: HistoryContact): Channel {
    const channel = draftChannelFor(contact);
    if (channel === null) throw new Error(`No Message Draft can be written for Contact ${contact.id} now.`);
    return channel;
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

  async function writeMessageDraft(contact: HistoryContact): Promise<MessageDraft> {
    const channel = draftChannelOf(contact);
    const language = chooseMessageLanguage(contact.jobAds, null);
    const written = await writeWithinLength({
      channel,
      language,
      aboutMe: currentAboutMe(),
      targetProfile: currentTargetProfile(),
      contact: { name: contact.name, title: contact.title, email: contact.email, phone: contact.phone },
      jobAds: contact.jobAds,
      contactResearch: contact.research,
      maximumLength: maximumLengthOf(channel),
      earlierMessagesToContact: storage
        .listSentMessages(contact.id)
        .map(({ channel, subject, body, sentAt }) => ({ channel, subject, body, sentAt })),
    });
    const subject = hasSubject(channel) ? written.subject : "";
    return { subject, body: written.body, contactId: contact.id, channel, language, generatedAt: clock.now().toISOString() };
  }

  async function generateAndSaveDraft(contact: HistoryContact): Promise<MessageDraft> {
    const draft = await writeMessageDraft(contact);
    storage.saveMessageDraft(draft);
    return draft;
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
      return storage.listOrphanAds().sort(currentRanking().compareJobAds);
    },

    adContacts() {
      enterDueFollowUps();
      const ranking = currentRanking();
      return storage
        .listAdContacts()
        .filter((contact) => belongsInTabs(contact.status))
        .map((contact) => ({ ...contact, jobAds: contact.jobAds.sort(ranking.compareJobAds) }))
        .sort(ranking.compareAdContacts);
    },

    contactHistory() {
      enterDueFollowUps();
      return storage.listAllContacts().filter((contact) => !belongsInTabs(contact.status));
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
    },

    sentMessages(contactId) {
      return storage.listSentMessages(contactId);
    },

    targetProfile: currentTargetProfile,

    editTargetProfile(targetProfile) {
      storage.saveTargetProfile(targetProfile);
    },

    aboutMe: currentAboutMe,

    editAboutMe(aboutMe) {
      storage.saveAboutMe(aboutMe);
    },
  };
}
