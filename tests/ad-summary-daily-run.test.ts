import { expect, test } from "vitest";
import type { ContactPerson } from "@/core";
import { aFoundJobAd, createTestCore } from "./support/test-core";

const anna: ContactPerson = { name: "Anna Andersson", title: "Recruiter", email: "anna@example.se", phone: null };

async function settle() {
  await new Promise((resolve) => setTimeout(resolve, 0));
}

test("a Daily Run writes the Ad Summary of every new Orphan Ad, so it is there before the ad is opened", async () => {
  const { core, jobAdSource } = createTestCore();
  jobAdSource.publish(aFoundJobAd({ sourceId: "1", description: "Bygg API:er i C#." }));
  jobAdSource.publish(aFoundJobAd({ sourceId: "2", description: "Bygg appar i React." }));

  await core.runDaily();

  for (const ad of core.orphanAds()) {
    expect(core.adSummary(ad.id)).not.toBeNull();
  }
});

test("a Daily Run does not summarize again an Orphan Ad whose text is unchanged", async () => {
  const { core, jobAdSource, adSummarizer } = createTestCore();
  jobAdSource.publish(aFoundJobAd({ sourceId: "1", description: "Bygg API:er i C#." }));

  await core.runDaily();
  await core.runDaily();

  expect(adSummarizer.summarizedTexts).toEqual(["Bygg API:er i C#."]);
});

test("a Daily Run skips ads without stored text and Job Ads that have a Contact", async () => {
  const { core, jobAdSource, adSummarizer } = createTestCore();
  jobAdSource.publish(aFoundJobAd({ sourceId: "1", description: null }));
  jobAdSource.publish(aFoundJobAd({ sourceId: "2", description: "Har en kontakt.", contactPersons: [anna] }));

  const result = await core.runDaily();

  expect(result.jobAdsFound).toBe(2);
  expect(adSummarizer.summarizedTexts).toEqual([]);
});

test("a summary that fails does not fail the Daily Run, and the ad is summarized when opened later", async () => {
  const { core, jobAdSource, adSummarizer } = createTestCore();
  jobAdSource.publish(aFoundJobAd({ sourceId: "1", description: "Bygg API:er i C#." }));
  adSummarizer.failWith(new Error("usage limit reached"));

  await core.runDaily();
  const [ad] = core.orphanAds();
  expect(core.dailyRunStatus()).toMatchObject({ state: "finished" });
  expect(core.adSummary(ad.id)).toBeNull();

  adSummarizer.succeedAgain();
  await core.summarizeAd(ad.id);
  expect(core.adSummary(ad.id)).not.toBeNull();
});

test("a Daily Run writes at most three Ad Summaries at a time", async () => {
  const { core, jobAdSource, adSummarizer } = createTestCore();
  for (const sourceId of ["1", "2", "3", "4", "5"]) {
    jobAdSource.publish(aFoundJobAd({ sourceId, description: `Annons ${sourceId}.` }));
  }
  adSummarizer.holdSummaries();

  const run = core.runDaily();
  await settle();
  expect(adSummarizer.summarizedTexts).toHaveLength(3);

  adSummarizer.finishPending();
  await run;
  expect(adSummarizer.summarizedTexts).toHaveLength(5);
});
