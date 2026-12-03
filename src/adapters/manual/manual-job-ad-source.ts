import type { FoundJobAd, JobAd, JobAdSource } from "@/core";
import { findGoneJobAds } from "@/adapters/web/gone-job-ads";

export class ManualJobAdSource implements JobAdSource {
  readonly name = "manual";

  async findJobAds(): Promise<FoundJobAd[]> {
    return [];
  }

  findRemovedJobAds(jobAds: JobAd[]): Promise<JobAd[]> {
    return findGoneJobAds(jobAds);
  }
}
