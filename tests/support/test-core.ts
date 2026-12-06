import { createJobHuntCore } from "@/core";
import type { FoundJobAd, JobAdDraft, ProfileSeed, Storage } from "@/core";
import { openDatabase } from "@/adapters/sqlite/database";
import { createSqliteStorage } from "@/adapters/sqlite/sqlite-storage";
import { ControllableClock } from "./controllable-clock";
import { FakeAdSummarizer } from "./fake-ad-summarizer";
import { FakeAgent } from "./fake-agent";
import { FakeJobAdSource } from "./fake-job-ad-source";
import { FakeMailSender } from "./fake-mail-sender";
import { FakeMessageWriter } from "./fake-message-writer";

const testProfileSeed: ProfileSeed = {
  targetProfile: {
    roles: ["Frontend developer"],
    seniority: { preferred: "junior", acceptsOthers: true },
    locations: [{ name: "Växjö", platsbankenMunicipalityId: "mmot_H3A_auW" }],
    includeRemote: true,
    employerPreference: "private",
  },
  aboutMe: { text: "A developer in Växjö.", ownMessages: [] },
};

export type TestCoreOptions = {
  emailSending?: boolean;
};

export function createTestCore({ emailSending = true }: TestCoreOptions = {}) {
  const jobAdSource = new FakeJobAdSource("platsbanken");
  const careerPageSource = new FakeJobAdSource("career-page");
  const manualSource = new FakeJobAdSource("manual");
  const agent = new FakeAgent();
  const messageWriter = new FakeMessageWriter();
  const adSummarizer = new FakeAdSummarizer();
  const mailSender = new FakeMailSender();
  const clock = new ControllableClock(new Date("2026-12-01T07:00:00"));
  const database = openDatabase(":memory:");
  const sentMessageRecording = { fails: false };
  const storageOnSameDatabase = (): Storage => {
    const storage = createSqliteStorage(database);
    return {
      ...storage,
      recordSentMessage(sentMessage, statusRecord) {
        if (sentMessageRecording.fails) throw new Error("database is locked");
        storage.recordSentMessage(sentMessage, statusRecord);
      },
    };
  };
  const coreOnSameDatabase = () =>
    createJobHuntCore({
      jobAdSources: [jobAdSource, careerPageSource, manualSource],
      agent,
      messageWriter,
      adSummarizer,
      mailSender: emailSending ? mailSender : undefined,
      clock,
      storage: storageOnSameDatabase(),
      seed: testProfileSeed,
    });
  const core = coreOnSameDatabase();
  return {
    core,
    restartedCore: coreOnSameDatabase,
    jobAdSource,
    careerPageSource,
    manualSource,
    agent,
    messageWriter,
    adSummarizer,
    mailSender,
    clock,
    /** From now on, storing a Sent Message fails, as when the database cannot be written. */
    failRecordingSentMessages() {
      sentMessageRecording.fails = true;
    },
  };
}

export function aFoundJobAd(overrides: Partial<FoundJobAd> = {}): FoundJobAd {
  return {
    source: "platsbanken",
    sourceId: "1000",
    title: "Developer",
    employerName: "Example AB",
    employerOrganizationNumber: "5560000000",
    location: "Växjö",
    remote: false,
    requiresExperience: true,
    adUrl: "https://arbetsformedlingen.se/platsbanken/annonser/1000",
    applyUrl: "https://example.se/jobs/1000/apply",
    publishedAt: "2026-11-30T09:00:00",
    closesAt: null,
    description: null,
    contactPersons: [],
    ...overrides,
  };
}

export function aJobAdDraft(overrides: Partial<JobAdDraft> = {}): JobAdDraft {
  return {
    title: "7-10 fullstackutvecklare",
    employerName: "E-hälsomyndigheten",
    location: "Kalmar",
    remote: false,
    requiresExperience: true,
    adUrl: "https://upgraded.se/konsultuppdrag/7-10-st-fullstackutvecklare",
    applyUrl: "https://portal.upgraded.se/inquiries/KF-172640",
    publishedAt: "2026-11-27T00:00:00",
    closesAt: "2026-12-04T23:59:59",
    description: "Fullstackutvecklare till agila team.",
    contactPersons: [],
    ...overrides,
  };
}
