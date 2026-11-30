import type { AboutMe } from "./about-me";
import type { AdContact, ContactStatus, HistoryContact, IdentifiedContactPerson } from "./contact";
import type { DailyRunEnding, DailyRunRecord } from "./daily-run";
import type { FoundJobAd, OrphanAd } from "./job-ad";
import type { MessageDraft, MessageDraftRequest, SentMessage, WrittenMessage } from "./message-draft";
import type { TargetProfile } from "./target-profile";

export interface JobAdSource {
  findJobAds(targetProfile: TargetProfile): Promise<FoundJobAd[]>;
}

export interface MessageWriter {
  writeMessage(request: MessageDraftRequest): Promise<WrittenMessage>;
}

export interface Clock {
  now(): Date;
}

export interface Storage {
  saveFoundJobAd(jobAd: FoundJobAd, seenAt: string): number;
  saveAdContact(person: IdentifiedContactPerson, jobAdId: number, foundAt: string): void;
  listOrphanAds(): OrphanAd[];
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
  loadTargetProfile(): TargetProfile | null;
  saveTargetProfile(targetProfile: TargetProfile): void;
  loadAboutMe(): AboutMe | null;
  saveAboutMe(aboutMe: AboutMe): void;
  findDailyRun(runDate: string): DailyRunRecord | null;
  claimDailyRun(runDate: string, startedAt: string): boolean;
  restartDailyRun(runDate: string, startedAt: string): void;
  endDailyRun(runDate: string, ending: DailyRunEnding): void;
}
