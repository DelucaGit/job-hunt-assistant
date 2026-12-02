import { expect, test } from "vitest";
import { aFoundJobAd, createTestCore } from "./support/test-core";

test("an Orphan Ad found by a Daily Run is new", async () => {
  const { core, jobAdSource } = createTestCore();
  jobAdSource.publish(aFoundJobAd({ sourceId: "1", title: "Frontend developer" }));

  await core.runDaily();

  expect(core.orphanAds().map((ad) => [ad.title, ad.isNew])).toEqual([["Frontend developer", true]]);
});

test("an Orphan Ad marked seen is no longer new, and one found later is", async () => {
  const { core, jobAdSource, clock } = createTestCore();
  jobAdSource.publish(aFoundJobAd({ sourceId: "1", title: "Frontend developer" }));
  await core.runDaily();

  core.markOrphanAdsSeen(core.orphanAds().map((ad) => ad.id));
  expect(core.orphanAds().map((ad) => [ad.title, ad.isNew])).toEqual([["Frontend developer", false]]);

  jobAdSource.publish(aFoundJobAd({ sourceId: "2", title: "Backend developer" }));
  clock.advanceDays(1);
  await core.runDaily();

  expect(
    core
      .orphanAds()
      .map((ad) => [ad.title, ad.isNew])
      .sort(),
  ).toEqual([
    ["Backend developer", true],
    ["Frontend developer", false],
  ]);
});

test("marking an Orphan Ad seen leaves the other Orphan Ads new", async () => {
  const { core, jobAdSource } = createTestCore();
  jobAdSource.publish(
    aFoundJobAd({ sourceId: "1", title: "Frontend developer" }),
    aFoundJobAd({ sourceId: "2", title: "Backend developer" }),
  );
  await core.runDaily();

  const frontend = core.orphanAds().find((ad) => ad.title === "Frontend developer")!;
  core.markOrphanAdsSeen([frontend.id]);
  core.markOrphanAdsSeen([frontend.id]);

  expect(
    core
      .orphanAds()
      .map((ad) => [ad.title, ad.isNew])
      .sort(),
  ).toEqual([
    ["Backend developer", true],
    ["Frontend developer", false],
  ]);
});

test("the new count of Orphan Ads follows marking them seen", async () => {
  const { core, jobAdSource } = createTestCore();
  jobAdSource.publish(
    aFoundJobAd({ sourceId: "1", title: "Frontend developer" }),
    aFoundJobAd({ sourceId: "2", title: "Backend developer" }),
  );
  await core.runDaily();
  expect(core.newCounts()).toMatchObject({ orphanAds: 2 });

  core.markOrphanAdsSeen([core.orphanAds()[0].id]);

  expect(core.newCounts()).toMatchObject({ orphanAds: 1 });
});
