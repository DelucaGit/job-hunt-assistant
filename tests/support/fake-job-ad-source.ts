import type { FoundJobAd, JobAdSource } from "@/core";

export class FakeJobAdSource implements JobAdSource {
  private published: FoundJobAd[] = [];

  publish(...jobAds: FoundJobAd[]): void {
    this.published.push(...jobAds);
  }

  async findJobAds(): Promise<FoundJobAd[]> {
    return [...this.published];
  }
}
