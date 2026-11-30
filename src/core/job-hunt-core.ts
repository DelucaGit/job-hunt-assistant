import { identifyContactPerson } from "./contact";
import type { AdContact } from "./contact";
import type { FoundJobAd, OrphanAd } from "./job-ad";
import type { Clock, JobAdSource, Storage } from "./ports";
import type { TargetProfile } from "./target-profile";

export type JobHuntCoreDependencies = {
  jobAdSources: JobAdSource[];
  clock: Clock;
  storage: Storage;
  targetProfile: TargetProfile;
};

export type DailyRunResult = {
  jobAdsFound: number;
};

export type JobHuntCore = {
  runDaily(): Promise<DailyRunResult>;
  orphanAds(): OrphanAd[];
  adContacts(): AdContact[];
};

export function createJobHuntCore(dependencies: JobHuntCoreDependencies): JobHuntCore {
  const { jobAdSources, clock, storage, targetProfile } = dependencies;

  async function findJobAdsInAllSources(): Promise<FoundJobAd[]> {
    const found: FoundJobAd[] = [];
    for (const source of jobAdSources) {
      found.push(...(await source.findJobAds(targetProfile)));
    }
    return found;
  }

  function saveJobAdWithItsContacts(jobAd: FoundJobAd, seenAt: string): void {
    const jobAdId = storage.saveFoundJobAd(jobAd, seenAt);
    jobAd.contactPersons
      .map((person) => identifyContactPerson(person, jobAd.employerName))
      .filter((person) => person !== null)
      .forEach((person) => storage.saveAdContact(person, jobAdId, seenAt));
  }

  return {
    async runDaily() {
      const foundJobAds = await findJobAdsInAllSources();
      const seenAt = clock.now().toISOString();
      foundJobAds.forEach((jobAd) => saveJobAdWithItsContacts(jobAd, seenAt));
      return { jobAdsFound: foundJobAds.length };
    },

    orphanAds() {
      return storage.listOrphanAds();
    },

    adContacts() {
      return storage.listAdContacts();
    },
  };
}
