import { dailyRunStatusOf, localRunDate } from "./daily-run";
import type { DailyRunResult, DailyRunStatus, ScheduledDailyRunOutcome } from "./daily-run";
import type { FoundJobAd, OrphanAd } from "./job-ad";
import type { Clock, JobAdSource, Storage } from "./ports";
import type { TargetProfile } from "./target-profile";

export type JobHuntCoreDependencies = {
  jobAdSources: JobAdSource[];
  clock: Clock;
  storage: Storage;
  targetProfile: TargetProfile;
};

export type JobHuntCore = {
  runDaily(): Promise<DailyRunResult>;
  runDailyIfDue(): Promise<ScheduledDailyRunOutcome>;
  dailyRunStatus(): DailyRunStatus;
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

  async function searchAndSave(): Promise<DailyRunResult> {
    const foundJobAds = await findJobAdsInAllSources();
    const seenAt = clock.now().toISOString();
    foundJobAds.forEach((jobAd) => storage.saveFoundJobAd(jobAd, seenAt));
    return { jobAdsFound: foundJobAds.length };
  }

  async function performDailyRun(runDate: string): Promise<DailyRunResult> {
    try {
      const result = await searchAndSave();
      storage.endDailyRun(runDate, { state: "finished", finishedAt: clock.now().toISOString(), ...result });
      return result;
    } catch (error) {
      storage.endDailyRun(runDate, { state: "failed", finishedAt: clock.now().toISOString() });
      throw error;
    }
  }

  return {
    runDaily() {
      const startedAt = clock.now();
      const runDate = localRunDate(startedAt);
      storage.restartDailyRun(runDate, startedAt.toISOString());
      return performDailyRun(runDate);
    },

    async runDailyIfDue() {
      const startedAt = clock.now();
      const runDate = localRunDate(startedAt);
      if (!storage.claimDailyRun(runDate, startedAt.toISOString())) {
        return { ran: false };
      }
      return { ran: true, ...(await performDailyRun(runDate)) };
    },

    dailyRunStatus() {
      const now = clock.now();
      return dailyRunStatusOf(storage.findDailyRun(localRunDate(now)), now);
    },

    orphanAds() {
      return storage.listOrphanAds();
    },
  };
}
