import type { FoundJobAd, JobAd, JobAdSource, JobAdSourceName } from "@/core";

export class FakeJobAdSource implements JobAdSource {
  private published: FoundJobAd[] = [];
  private withdrawnSourceIds = new Set<string>();
  private failure: Error | null = null;

  constructor(readonly name: JobAdSourceName) {}

  publish(...jobAds: FoundJobAd[]): void {
    this.published.push(...jobAds.map((jobAd) => ({ ...jobAd, source: this.name })));
  }

  withdraw(sourceId: string): void {
    this.published = this.published.filter((jobAd) => jobAd.sourceId !== sourceId);
    this.withdrawnSourceIds.add(sourceId);
  }

  failWith(error: Error): void {
    this.failure = error;
  }

  async findJobAds(): Promise<FoundJobAd[]> {
    if (this.failure) {
      throw this.failure;
    }
    return [...this.published];
  }

  async findRemovedJobAds(jobAds: JobAd[]): Promise<JobAd[]> {
    return jobAds.filter((jobAd) => this.withdrawnSourceIds.has(jobAd.sourceId));
  }
}
