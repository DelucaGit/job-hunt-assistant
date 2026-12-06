import { NothingToSummarizeError } from "./ad-summary";
import type { AdSummary } from "./ad-summary";
import type { AdSummarizer, Clock, Storage } from "./ports";

export type AdSummarizing = {
  summaryOf(jobAdId: number): AdSummary | null;
  summarize(jobAdId: number): Promise<AdSummary>;
  /**
   * Writes the Ad Summary of each of these Job Ads that has stored text but no summary for it, a few at a time.
   * Never rejects: an ad whose summary fails is left without one, to be summarized when it is opened.
   */
  summarizeMissing(jobAdIds: number[]): Promise<void>;
};

// Enough to get through a Daily Run's new ads quickly, without many agent runs at once.
const summariesAtATime = 3;

export function createAdSummarizing({
  adSummarizer,
  clock,
  storage,
}: {
  adSummarizer: AdSummarizer;
  clock: Clock;
  storage: Storage;
}): AdSummarizing {
  // An ad opened twice while its summary is being written waits for the same agent run instead of starting another.
  const inProgress = new Map<number, Promise<AdSummary>>();

  function textOf(jobAdId: number): string | null {
    const text = storage.findJobAd(jobAdId)?.description?.trim() ?? "";
    return text === "" ? null : text;
  }

  // A stored summary counts only while the ad's text is the text it was written from: a Daily Run may update it.
  function summaryOf(jobAdId: number): AdSummary | null {
    const text = textOf(jobAdId);
    const stored = storage.findAdSummary(jobAdId);
    return text !== null && stored !== null && stored.summarizedText === text ? stored.summary : null;
  }

  async function writeSummary(jobAdId: number): Promise<AdSummary> {
    const jobAd = storage.findJobAd(jobAdId);
    const text = textOf(jobAdId);
    if (jobAd === null || text === null) throw new NothingToSummarizeError(jobAdId);
    const summary = await adSummarizer.summarizeAd({ ...jobAd, description: text });
    storage.saveAdSummary(jobAdId, summary, text, clock.now().toISOString());
    return summary;
  }

  async function summarize(jobAdId: number): Promise<AdSummary> {
    const stored = summaryOf(jobAdId);
    if (stored !== null) return stored;
    const running = inProgress.get(jobAdId);
    if (running) return running;
    const run = writeSummary(jobAdId).finally(() => inProgress.delete(jobAdId));
    inProgress.set(jobAdId, run);
    return run;
  }

  return {
    summaryOf,
    summarize,

    async summarizeMissing(jobAdIds) {
      const queue = jobAdIds.filter((jobAdId) => textOf(jobAdId) !== null && summaryOf(jobAdId) === null);
      async function summarizeFromQueue(): Promise<void> {
        for (let jobAdId = queue.shift(); jobAdId !== undefined; jobAdId = queue.shift()) {
          await summarize(jobAdId).catch(() => undefined);
        }
      }
      await Promise.all(Array.from({ length: summariesAtATime }, summarizeFromQueue));
    },
  };
}
