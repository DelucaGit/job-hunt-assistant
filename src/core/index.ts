export { createJobHuntCore } from "./job-hunt-core";
export type { JobHuntCore, JobHuntCoreDependencies } from "./job-hunt-core";
export type { ProfileSeed } from "./profiles";
export type { ContactTabName, CountedTabName, StartTab, TabCount, TabCounts, TabName } from "./tabs";
export type { AboutMe } from "./about-me";
export { NothingToSummarizeError } from "./ad-summary";
export type { AdSummary } from "./ad-summary";
export type {
  DailyRunEnding,
  DailyRunRecord,
  DailyRunResult,
  DailyRunStatus,
  ScheduledDailyRunOutcome,
} from "./daily-run";
export type {
  BlockedCompany,
  Company,
  CompanyOrigin,
  CompanyStanding,
  FoundCompany,
  TargetCompany,
} from "./company";
export { coldContactRoles, InvalidEmailAddressError } from "./contact";
export type {
  AdContact,
  ColdContact,
  ColdContactRole,
  Contact,
  FoundColdContact,
  ContactPerson,
  ContactProfile,
  ContactResearchFact,
  ContactStatus,
  ContactStatusRecord,
  FollowUpReason,
  FoundContact,
  HistoryContact,
  TimedContact,
  IdentifiedContactPerson,
  IdentifiedFoundContact,
} from "./contact";
export { allowedStatusChanges, statusChangesFor } from "./contact-status";
export type { StatusChange } from "./contact-status";
export { contactSearchUrlOf, InvalidJobAdError } from "./job-ad";
export type { AddedJobAdLanding, AddingReading } from "./job-ad-adding";
export type {
  FoundJobAd,
  JobAd,
  JobAdDraft,
  JobAdPageReading,
  JobAdSourceName,
  OrphanAd,
  StoredJobAd,
} from "./job-ad";
export { channels, connectionNoteMaximumLength, draftChannelFor, hasSubject, messageLanguages } from "./message-draft";
export type {
  Channel,
  DraftGeneration,
  DraftRewrite,
  DraftRewriteRequest,
  EarlierMessage,
  FinalMessage,
  MessageDraft,
  MessageDraftRequest,
  MessageLanguage,
  SentMessage,
  WrittenMessage,
} from "./message-draft";
export type { VoiceExample } from "./voice";
export type { AdSummarizer, Agent, Clock, JobAdSource, MailSender, MessageWriter, OutgoingEmail, Storage } from "./ports";
export {
  EmailNotSentError,
  EmailRejectedError,
  EmailSentButNotRecordedError,
  MailServerUnreachableError,
  SendingAccountNotSetUpError,
  SendingAccountRejectedError,
} from "./sending-account";
export type { SendFailureCodes } from "./sending-account";
export {
  employerTypes,
  InvalidTargetProfileError,
  locationSeparator,
  locationsAsText,
  seniorities,
} from "./target-profile";
export type { EmployerType, Seniority, TargetLocation, TargetProfile, TargetProfileInput } from "./target-profile";
