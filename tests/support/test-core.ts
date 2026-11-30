import { createJobHuntCore } from "@/core";
import type { FoundJobAd, TargetProfile } from "@/core";
import { openDatabase } from "@/adapters/sqlite/database";
import { createSqliteStorage } from "@/adapters/sqlite/sqlite-storage";
import { ControllableClock } from "./controllable-clock";
import { FakeAgent } from "./fake-agent";
import { FakeJobAdSource } from "./fake-job-ad-source";

const testTargetProfile: TargetProfile = {
  locations: [{ name: "Växjö", platsbankenMunicipalityId: "mmot_H3A_auW" }],
  includeRemote: true,
};

export function createTestCore() {
  const jobAdSource = new FakeJobAdSource();
  const agent = new FakeAgent();
  const clock = new ControllableClock(new Date("2026-12-01T07:00:00"));
  const storage = createSqliteStorage(openDatabase(":memory:"));
  const core = createJobHuntCore({
    jobAdSources: [jobAdSource],
    agent,
    clock,
    storage,
    targetProfile: testTargetProfile,
  });
  return { core, jobAdSource, agent, clock };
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
    contactPersons: [],
    ...overrides,
  };
}
