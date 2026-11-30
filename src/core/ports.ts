import type { AboutMe } from "./about-me";
import type {
  AdContact,
  ContactPerson,
  ContactProfile,
  ContactStatus,
  FoundContact,
  HistoryContact,
  IdentifiedFoundContact,
} from "./contact";
import type { DailyRunEnding, DailyRunRecord } from "./daily-run";
import type { FoundJobAd, JobAd, OrphanAd } from "./job-ad";
import type { MessageDraft, MessageDraftRequest, SentMessage, WrittenMessage } from "./message-draft";
import type { TargetProfile } from "./target-profile";

export interface JobAdSource {
  findJobAds(targetProfile: TargetProfile): Promise<FoundJobAd[]>;
}

export interface Agent {
  findContact(jobAd: JobAd): Promise<FoundContact | null>;
  researchContact(person: ContactPerson, jobAd: JobAd): Promise<ContactProfile>;
}

export interface MessageWriter {
  writeMessage(request: MessageDraftRequest): Promise<WrittenMessage>;
}

export interface Clock {
  now(): Date;
}

export interface Storage {
  saveFoundJobAd(jobAd: FoundJobAd, seenAt: string): JobAd;
  linkKnownContact(identityKey: string, jobAdId: number): boolean;
  saveNewAdContact(contact: IdentifiedFoundContact, jobAdId: number, foundAt: string): void;
  markContactSearched(jobAdId: number, searchedAt: string): void;
  countContactsWithStatus(status: ContactStatus): number;
  listOrphanAds(): OrphanAd[];
  listOrphanAdsAwaitingContactSearch(): OrphanAd[];
  listAdContacts(): AdContact[];
  listAllContacts(): HistoryContact[];
  findContact(contactId: number): HistoryContact | null;
  setContactStatus(contactId: number, status: ContactStatus): void;
  deleteContactAndSuppress(contactId: number, suppressionMarkers: string[]): void;
  isSuppressed(suppressionMarkers: string[]): boolean;
  saveMessageDraft(draft: MessageDraft): void;
  findMessageDraft(contactId: number): MessageDraft | null;
  recordSentMessage(sentMessage: Omit<SentMessage, "id">, newStatus: ContactStatus): void;
  listSentMessages(contactId: number): SentMessage[];
  listRecentSentMessages(limit: number): SentMessage[];
  savePastedProfile(contactId: number, text: string, pastedAt: string): void;
  deletePastedProfile(contactId: number): void;
  findPastedProfile(contactId: number): string | null;
  loadTargetProfile(): TargetProfile | null;
  saveTargetProfile(targetProfile: TargetProfile): void;
  loadAboutMe(): AboutMe | null;
  saveAboutMe(aboutMe: AboutMe): void;
  findDailyRun(runDate: string): DailyRunRecord | null;
  claimDailyRun(runDate: string, startedAt: string): boolean;
  restartDailyRun(runDate: string, startedAt: string): void;
  endDailyRun(runDate: string, ending: DailyRunEnding): void;
}
