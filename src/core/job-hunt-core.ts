import type { AboutMe } from "./about-me";
import { createAdSummarizing } from "./ad-summarizing";
import type { AdSummary } from "./ad-summary";
import type { BlockedCompany, FoundCompany, TargetCompany } from "./company";
import { createCompanyDirectory } from "./company-directory";
import type { AdContact, ColdContact, Contact, TimedContact } from "./contact";
import { createContactTracking } from "./contact-tracking";
import type { DailyRunResult, DailyRunStatus, ScheduledDailyRunOutcome } from "./daily-run";
import { createDailyRunner } from "./daily-runner";
import type { JobAdDraft, OrphanAd } from "./job-ad";
import { createJobAdAdding } from "./job-ad-adding";
import type { AddedJobAdLanding, AddingReading } from "./job-ad-adding";
import type { DraftGeneration, DraftRewrite, FinalMessage, MessageDraft, SentMessage } from "./message-draft";
import { createMessageDrafting } from "./message-drafting";
import type { AdSummarizer, Agent, Clock, JobAdSource, MailSender, MessageWriter, Storage } from "./ports";
import { createProfiles } from "./profiles";
import type { ProfileSeed } from "./profiles";
import { createTabs } from "./tabs";
import type { ContactTabName, StartTab, TabCounts } from "./tabs";
import type { TargetProfile, TargetProfileInput } from "./target-profile";

export type JobHuntCoreDependencies = {
  jobAdSources: JobAdSource[];
  agent: Agent;
  messageWriter: MessageWriter;
  adSummarizer: AdSummarizer;
  /** Optional: without it, Email sending is unavailable and only "I've sent it" records a Sent Message. */
  mailSender?: MailSender;
  clock: Clock;
  storage: Storage;
  seed: ProfileSeed;
};

export type JobHuntCore = {
  runDaily(): Promise<DailyRunResult>;
  runDailyIfDue(): Promise<ScheduledDailyRunOutcome>;
  dailyRunStatus(): DailyRunStatus;
  startTab(): StartTab;
  tabCounts(): TabCounts;
  contactTabOf(contactId: number): ContactTabName | null;
  orphanAds(): OrphanAd[];
  /** The Orphan Ad with this Job Ad id, or null when that Job Ad is not (or no longer) in the Orphan Ads list. */
  orphanAd(jobAdId: number): OrphanAd | null;
  /** Marks the Orphan Ad as opened, so it is no longer Unseen. */
  markOrphanAdSeen(jobAdId: number): void;
  /** The Job Ad's Ad Summary, or null when none was written for its current text yet. */
  adSummary(jobAdId: number): AdSummary | null;
  /** Writes the Job Ad's Ad Summary if it has none for its current text. Rejects when the ad has no stored text. */
  summarizeAd(jobAdId: number): Promise<AdSummary>;
  adContacts(): AdContact[];
  coldContacts(): ColdContact[];
  followUp(): TimedContact[];
  contactHistory(): TimedContact[];
  markContactSeen(contactId: number): void;
  markContacted(contactId: number): void;
  markAccepted(contactId: number): Promise<MessageDraft>;
  markReplied(contactId: number): void;
  saveEmail(contactId: number, email: string): void;
  dismiss(contactId: number): void;
  erase(contactId: number): void;
  generateMessageDraft(contactId: number, generation?: DraftGeneration): Promise<MessageDraft>;
  rewriteMessageDraft(contactId: number, rewrite: DraftRewrite): Promise<MessageDraft>;
  messageDraft(contactId: number): MessageDraft | null;
  markSent(contactId: number, finalMessage: FinalMessage): void;
  /** The address an Email to the Contact would go to, or null when the Contact cannot be emailed from the app now. */
  emailRecipientOf(contact: Contact): string | null;
  sendEmail(contactId: number, finalMessage: FinalMessage): Promise<void>;
  sentMessages(contactId: number): SentMessage[];
  pastedProfile(contactId: number): string | null;
  savePastedProfile(contactId: number, text: string): void;
  targetProfile(): TargetProfile;
  editTargetProfile(input: TargetProfileInput): void;
  aboutMe(): AboutMe;
  editAboutMe(aboutMe: AboutMe): void;
  targetCompanies(): TargetCompany[];
  blockedCompanies(): BlockedCompany[];
  addTargetCompany(company: FoundCompany): void;
  removeTargetCompany(companyId: number): void;
  blockCompany(companyName: string): void;
  unblockCompany(companyId: number): void;
  readJobAdPage(url: string): Promise<AddingReading>;
  addJobAd(draft: JobAdDraft): AddedJobAdLanding;
  completeContactWork(jobAdId: number): Promise<void>;
};

export function createJobHuntCore(dependencies: JobHuntCoreDependencies): JobHuntCore {
  const { jobAdSources, agent, messageWriter, adSummarizer, mailSender, clock, storage, seed } = dependencies;
  const companies = createCompanyDirectory(storage);
  const profiles = createProfiles(storage, seed);
  const contacts = createContactTracking(storage, clock);
  const summarizing = createAdSummarizing({ adSummarizer, clock, storage });
  const dailyRunner = createDailyRunner({
    jobAdSources,
    agent,
    clock,
    storage,
    companies,
    profiles,
    contacts,
    summarizing,
  });
  const drafting = createMessageDrafting({ messageWriter, mailSender, clock, storage, profiles, contacts });
  const tabs = createTabs({ storage, companies, profiles, contacts, clock });
  const adding = createJobAdAdding({ agent, companies, clock, storage });

  return {
    runDaily: dailyRunner.runDaily,
    runDailyIfDue: dailyRunner.runDailyIfDue,
    dailyRunStatus: dailyRunner.dailyRunStatus,
    startTab: tabs.startTab,
    tabCounts: tabs.tabCounts,
    contactTabOf: tabs.contactTabOf,
    orphanAds: tabs.orphanAds,
    orphanAd: tabs.orphanAd,

    markOrphanAdSeen(jobAdId) {
      storage.markJobAdsSeen([jobAdId], clock.now().toISOString());
    },

    adSummary: summarizing.summaryOf,
    summarizeAd: summarizing.summarize,
    adContacts: tabs.adContacts,
    coldContacts: tabs.coldContacts,
    followUp: tabs.followUp,
    contactHistory: tabs.contactHistory,

    markContactSeen(contactId) {
      storage.markContactSeen(contactId, clock.now().toISOString());
    },

    markContacted: contacts.markContacted,

    async markAccepted(contactId) {
      contacts.markAccepted(contactId);
      return drafting.generate(contactId);
    },

    markReplied: contacts.markReplied,
    saveEmail: contacts.saveEmail,
    dismiss: contacts.dismiss,
    erase: contacts.erase,
    generateMessageDraft: drafting.generate,
    rewriteMessageDraft: drafting.rewrite,
    messageDraft: drafting.draftOf,
    markSent: drafting.markSent,
    emailRecipientOf: drafting.emailRecipientOf,
    sendEmail: drafting.sendEmail,
    sentMessages: drafting.sentMessages,
    pastedProfile: drafting.pastedProfile,
    savePastedProfile: drafting.savePastedProfile,
    targetProfile: profiles.targetProfile,
    editTargetProfile: profiles.editTargetProfile,
    aboutMe: profiles.aboutMe,
    editAboutMe: profiles.editAboutMe,

    targetCompanies() {
      return companies.targetCompanies().sort(profiles.ranking().compareCompanies);
    },

    blockedCompanies: companies.blockedCompanies,
    addTargetCompany: companies.makeTarget,
    removeTargetCompany: companies.remove,
    blockCompany: companies.block,
    unblockCompany: companies.remove,
    readJobAdPage: adding.readJobAdPage,
    addJobAd: adding.addJobAd,
    completeContactWork: adding.completeContactWork,
  };
}
