export { createJobHuntCore } from "./job-hunt-core";
export type { JobHuntCore, JobHuntCoreDependencies } from "./job-hunt-core";
export type { ProfileSeed } from "./profiles";
export type { ContactTabName, StartTab } from "./tabs";
export type { AboutMe } from "./about-me";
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
export { contactSearchUrlOf } from "./job-ad";
export type { FoundJobAd, JobAd, JobAdSourceName, OrphanAd, StoredJobAd } from "./job-ad";
export { channels, connectionNoteMaximumLength, draftChannelFor, hasSubject, messageLanguages } from "./message-draft";
export type {
  Channel,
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
export type { UnseenCounts, TabCounts } from "./tabs";
export type { VoiceExample } from "./voice";
export type { Agent, Clock, JobAdSource, MessageWriter, Storage } from "./ports";
export {
  employerTypes,
  InvalidTargetProfileError,
  locationSeparator,
  locationsAsText,
  seniorities,
} from "./target-profile";
export type { EmployerType, Seniority, TargetLocation, TargetProfile, TargetProfileInput } from "./target-profile";
