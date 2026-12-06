import type { AboutMe } from "./about-me";
import type { AdSummary } from "./ad-summary";
import type { Company, CompanyOrigin, CompanyStanding, FoundCompany, TargetCompany } from "./company";
import type {
  AdContact,
  ContactPerson,
  ContactProfile,
  ContactStatus,
  ContactStatusRecord,
  FoundColdContact,
  FoundContact,
  HistoryContact,
  IdentifiedFoundContact,
} from "./contact";
import type { DailyRunEnding, DailyRunRecord } from "./daily-run";
import type { FoundJobAd, JobAd, JobAdPageReading, JobAdSourceName, OrphanAd, StoredJobAd } from "./job-ad";
import type { MessageDraft, MessageDraftRequest, SentMessage, WrittenMessage } from "./message-draft";
import type { TargetProfile } from "./target-profile";

export interface JobAdSource {
  readonly name: JobAdSourceName;
  findJobAds(targetProfile: TargetProfile, careerPagesToRead: TargetCompany[]): Promise<FoundJobAd[]>;
  findRemovedJobAds(jobAds: JobAd[]): Promise<JobAd[]>;
}

export interface Agent {
  findContact(jobAd: JobAd): Promise<FoundContact | null>;
  researchContact(person: ContactPerson, jobAd: JobAd): Promise<ContactProfile>;
  findTargetCompanies(targetProfile: TargetProfile): Promise<FoundCompany[]>;
  findColdContacts(company: Company): Promise<FoundColdContact[]>;
  readJobAdPage(url: string): Promise<JobAdPageReading>;
}

export interface AdSummarizer {
  /** Summarizes a Job Ad from its stored text, which is never empty here. */
  summarizeAd(jobAd: JobAd): Promise<AdSummary>;
}

export interface MessageWriter {
  writeMessage(request: MessageDraftRequest): Promise<WrittenMessage>;
}

export type OutgoingEmail = {
  to: string;
  subject: string;
  body: string;
};

export interface MailSender {
  /**
   * Sends a plain-text Email and resolves with its Message-ID. Rejects with the errors in
   * sending-account.ts, never with the mail transport's own error.
   */
  sendEmail(email: OutgoingEmail): Promise<string>;
}

export interface Clock {
  now(): Date;
}

export interface Storage {
  saveFoundJobAd(jobAd: FoundJobAd, seenAt: string): StoredJobAd;
  findJobAd(jobAdId: number): StoredJobAd | null;
  listOpenJobAds(): StoredJobAd[];
  mergeJobAd(mergedJobAdId: number, keptJobAdId: number): void;
  closeJobAds(jobAdIds: number[], closedAt: string): void;
  markJobAdsSeen(jobAdIds: number[], seenAt: string): void;
  linkKnownContact(identityKey: string, jobAdId: number): boolean;
  isKnownContact(identityKey: string): boolean;
  saveNewAdContact(contact: IdentifiedFoundContact, companyName: string, jobAdId: number, foundAt: string): void;
  saveContactProfile(contactId: number, profile: ContactProfile): void;
  saveNewColdContact(contact: IdentifiedFoundContact, companyName: string, foundAt: string): void;
  markContactSearched(jobAdId: number, searchedAt: string): void;
  listOrphanAds(): OrphanAd[];
  listOrphanAdsAwaitingContactSearch(): OrphanAd[];
  listAdContacts(): AdContact[];
  listAllContacts(): HistoryContact[];
  findContact(contactId: number): HistoryContact | null;
  saveContactStatus(contactId: number, statusRecord: ContactStatusRecord): void;
  saveContactEmail(contactId: number, email: string): void;
  deleteContactAndSuppress(contactId: number, suppressionMarkers: string[]): void;
  recordContactActivity(contactId: number, activeAt: string): void;
  markContactSeen(contactId: number, seenAt: string): void;
  markContactUnseen(contactId: number): void;
  listContactsLastActiveBefore(statuses: ContactStatus[], before: string): HistoryContact[];
  listContactsStatusChangedBefore(statuses: ContactStatus[], before: string): HistoryContact[];
  deleteContactResearchAndPastedProfile(contactId: number): void;
  isSuppressed(suppressionMarkers: string[]): boolean;
  listCompanies(): Company[];
  findCompany(companyId: number): Company | null;
  addCompanyIfNew(company: FoundCompany, companyKey: string, origin: CompanyOrigin): void;
  saveCompanyStanding(company: FoundCompany, companyKey: string, origin: CompanyOrigin, standing: CompanyStanding): void;
  setCompanyStanding(companyId: number, standing: CompanyStanding): void;
  markColdContactsSearched(companyId: number, searchedAt: string): void;
  markCareerPagesRead(companyIds: number[], readAt: string): void;
  saveMessageDraft(draft: MessageDraft): void;
  findMessageDraft(contactId: number): MessageDraft | null;
  recordSentMessage(sentMessage: Omit<SentMessage, "id">, statusRecord: ContactStatusRecord): void;
  listSentMessages(contactId: number): SentMessage[];
  listRecentSentMessages(limit: number): SentMessage[];
  savePastedProfile(contactId: number, text: string, pastedAt: string): void;
  deletePastedProfile(contactId: number): void;
  findPastedProfile(contactId: number): string | null;
  saveAdSummary(jobAdId: number, summary: AdSummary, summarizedText: string, summarizedAt: string): void;
  /** The last Ad Summary written for the Job Ad, with the ad text it was written from. */
  findAdSummary(jobAdId: number): { summary: AdSummary; summarizedText: string } | null;
  loadTargetProfile(): TargetProfile | null;
  saveTargetProfile(targetProfile: TargetProfile): void;
  loadAboutMe(): AboutMe | null;
  saveAboutMe(aboutMe: AboutMe): void;
  findDailyRun(runDate: string): DailyRunRecord | null;
  claimDailyRun(runDate: string, startedAt: string): boolean;
  restartDailyRun(runDate: string, startedAt: string): void;
  endDailyRun(runDate: string, ending: DailyRunEnding): void;
}
