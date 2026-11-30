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

  return {
    async runDaily() {
      const foundJobAds = await findJobAdsInAllSources();
      const seenAt = clock.now().toISOString();
      foundJobAds.forEach((jobAd) => storage.saveFoundJobAd(jobAd, seenAt));
      return { jobAdsFound: foundJobAds.length };
    },

    orphanAds() {
      return storage.listOrphanAds();
    },
  };
}
