import { createJobHuntCore } from "@/core";
import type { FoundJobAd, ProfileSeed } from "@/core";
import { openDatabase } from "@/adapters/sqlite/database";
import { createSqliteStorage } from "@/adapters/sqlite/sqlite-storage";
import { ControllableClock } from "./controllable-clock";
import { FakeAgent } from "./fake-agent";
import { FakeJobAdSource } from "./fake-job-ad-source";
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

export function createTestCore() {
  const jobAdSource = new FakeJobAdSource("platsbanken");
  const careerPageSource = new FakeJobAdSource("career-page");
  const agent = new FakeAgent();
  const messageWriter = new FakeMessageWriter();
  const clock = new ControllableClock(new Date("2026-12-01T07:00:00"));
  const database = openDatabase(":memory:");
  const coreOnSameDatabase = () =>
    createJobHuntCore({
      jobAdSources: [jobAdSource, careerPageSource],
      agent,
      messageWriter,
      clock,
      storage: createSqliteStorage(database),
      seed: testProfileSeed,
    });
  const core = coreOnSameDatabase();
  return { core, restartedCore: coreOnSameDatabase, jobAdSource, careerPageSource, agent, messageWriter, clock };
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
