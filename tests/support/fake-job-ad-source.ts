import type { FoundJobAd, JobAdSource } from "@/core";

export class FakeJobAdSource implements JobAdSource {
  private published: FoundJobAd[] = [];
  private failure: Error | null = null;

  publish(...jobAds: FoundJobAd[]): void {
    this.published.push(...jobAds);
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
}
