import type { AdSummarizer, AdSummary, JobAd } from "@/core";

export class FakeAdSummarizer implements AdSummarizer {
  /** The ad texts summarized, in order. */
  readonly summarizedTexts: string[] = [];
  private failure: Error | null = null;
  private pending: Array<() => void> | null = null;

  failWith(error: Error): void {
    this.failure = error;
  }

  succeedAgain(): void {
    this.failure = null;
  }

  /** From now on, summaries wait until finishPending() is called, as a slow agent run would. */
  holdSummaries(): void {
    this.pending = [];
  }

  finishPending(): void {
    const waiting = this.pending ?? [];
    this.pending = null;
    waiting.forEach((finish) => finish());
  }

  async summarizeAd(jobAd: JobAd): Promise<AdSummary> {
    const text = jobAd.description ?? "";
    this.summarizedTexts.push(text);
    if (this.pending) await new Promise<void>((resolve) => this.pending?.push(resolve));
    if (this.failure) throw this.failure;
    return { tasks: [`Do what "${text}" says`], techStack: ["TypeScript"], languages: ["Swedish"] };
  }
}
