import { expect, test } from "vitest";
import { NothingToSummarizeError } from "@/core";
import { aFoundJobAd, aJobAdDraft, createTestCore } from "./support/test-core";

test("a Job Ad has no Ad Summary until it is summarized, and keeps it after", async () => {
  const { core, adSummarizer } = createTestCore();
  const { jobAdId } = core.addJobAd(aJobAdDraft({ description: "Bygg API:er i C#." }));
  expect(core.adSummary(jobAdId)).toBeNull();

  const summary = await core.summarizeAd(jobAdId);

  expect(summary).toEqual({ tasks: ['Do what "Bygg API:er i C#." says'], techStack: ["TypeScript"], languages: ["Swedish"] });
  expect(core.adSummary(jobAdId)).toEqual(summary);
  expect(adSummarizer.summarizedTexts).toEqual(["Bygg API:er i C#."]);
});

test("an Ad Summary is written once: summarizing again, or after a restart, reuses it", async () => {
  const { core, restartedCore, adSummarizer } = createTestCore();
  const { jobAdId } = core.addJobAd(aJobAdDraft({ description: "Bygg API:er i C#." }));

  await core.summarizeAd(jobAdId);
  await core.summarizeAd(jobAdId);
  await restartedCore().summarizeAd(jobAdId);

  expect(adSummarizer.summarizedTexts).toHaveLength(1);
  expect(restartedCore().adSummary(jobAdId)).not.toBeNull();
});

test("an ad opened twice while its summary is being written starts one agent run", async () => {
  const { core, adSummarizer } = createTestCore();
  const { jobAdId } = core.addJobAd(aJobAdDraft({ description: "Bygg API:er i C#." }));
  adSummarizer.holdSummaries();

  const first = core.summarizeAd(jobAdId);
  const second = core.summarizeAd(jobAdId);
  adSummarizer.finishPending();

  expect(await second).toEqual(await first);
  expect(adSummarizer.summarizedTexts).toHaveLength(1);
});

test("when a Daily Run changes the ad's text, the old Ad Summary no longer counts and a new one is written", async () => {
  const { core, jobAdSource, adSummarizer } = createTestCore();
  jobAdSource.publish(aFoundJobAd({ sourceId: "1", description: "Första texten." }));
  await core.runDaily();
  const [ad] = core.orphanAds();
  adSummarizer.failWith(new Error("usage limit reached"));

  jobAdSource.publish(aFoundJobAd({ sourceId: "1", description: "Andra texten." }));
  await core.runDaily();

  expect(core.adSummary(ad.id)).toBeNull();
  adSummarizer.succeedAgain();
  await core.summarizeAd(ad.id);
  expect(core.adSummary(ad.id)?.tasks).toEqual(['Do what "Andra texten." says']);
});

test("an ad without stored text cannot be summarized", async () => {
  const { core, adSummarizer } = createTestCore();
  const { jobAdId } = core.addJobAd(aJobAdDraft({ description: "   " }));

  await expect(core.summarizeAd(jobAdId)).rejects.toThrow(NothingToSummarizeError);
  expect(core.adSummary(jobAdId)).toBeNull();
  expect(adSummarizer.summarizedTexts).toEqual([]);
});

test("a failed summary stores nothing, and the next try runs the agent again", async () => {
  const { core, adSummarizer } = createTestCore();
  const { jobAdId } = core.addJobAd(aJobAdDraft({ description: "Bygg API:er i C#." }));
  adSummarizer.failWith(new Error("usage limit reached"));

  await expect(core.summarizeAd(jobAdId)).rejects.toThrow("usage limit reached");
  expect(core.adSummary(jobAdId)).toBeNull();

  adSummarizer.succeedAgain();
  await core.summarizeAd(jobAdId);
  expect(adSummarizer.summarizedTexts).toHaveLength(2);
  expect(core.adSummary(jobAdId)).not.toBeNull();
});
