import { expect, test } from "vitest";
import { aFoundJobAd, createTestCore } from "./support/test-core";

test("the same Platsbanken ad found by two Daily Runs is one Orphan Ad", async () => {
  const { core, jobAdSource } = createTestCore();
  jobAdSource.publish(aFoundJobAd({ sourceId: "31389343", title: "Frontend developer" }));

  await core.runDaily();
  await core.runDaily();

  expect(core.orphanAds().map((ad) => ad.title)).toEqual(["Frontend developer"]);
});
