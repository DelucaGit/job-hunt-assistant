import { expect, test } from "vitest";
import { aFoundJobAd, createTestCore } from "./support/test-core";

test("an Orphan Ad found by a Daily Run is Unseen", async () => {
  const { core, jobAdSource } = createTestCore();
  jobAdSource.publish(aFoundJobAd({ sourceId: "1", title: "Frontend developer" }));

  await core.runDaily();

  expect(core.orphanAds().map((ad) => [ad.title, ad.isUnseen])).toEqual([["Frontend developer", true]]);
});

test("an opened Orphan Ad is no longer Unseen, and one found later is", async () => {
  const { core, jobAdSource, clock } = createTestCore();
  jobAdSource.publish(aFoundJobAd({ sourceId: "1", title: "Frontend developer" }));
  await core.runDaily();

  core.markOrphanAdSeen(core.orphanAds()[0].id);
  expect(core.orphanAds().map((ad) => [ad.title, ad.isUnseen])).toEqual([["Frontend developer", false]]);

  jobAdSource.publish(aFoundJobAd({ sourceId: "2", title: "Backend developer" }));
  clock.advanceDays(1);
  await core.runDaily();

  expect(
    core
      .orphanAds()
      .map((ad) => [ad.title, ad.isUnseen])
      .sort(),
  ).toEqual([
    ["Backend developer", true],
    ["Frontend developer", false],
  ]);
});

test("opening an Orphan Ad marks only that ad seen, also when it is opened again", async () => {
  const { core, jobAdSource } = createTestCore();
  jobAdSource.publish(
    aFoundJobAd({ sourceId: "1", title: "Frontend developer" }),
    aFoundJobAd({ sourceId: "2", title: "Backend developer" }),
  );
  await core.runDaily();
  const frontend = core.orphanAds().find((ad) => ad.title === "Frontend developer")!;
  const backend = core.orphanAds().find((ad) => ad.title === "Backend developer")!;

  core.markOrphanAdSeen(frontend.id);
  core.markOrphanAdSeen(frontend.id);

  expect(core.orphanAd(frontend.id)?.isUnseen).toBe(false);
  expect(core.orphanAd(backend.id)?.isUnseen).toBe(true);
});

test("the Unseen count of Orphan Ads follows opening them", async () => {
  const { core, jobAdSource } = createTestCore();
  jobAdSource.publish(
    aFoundJobAd({ sourceId: "1", title: "Frontend developer" }),
    aFoundJobAd({ sourceId: "2", title: "Backend developer" }),
  );
  await core.runDaily();
  expect(core.tabCounts()["Orphan Ads"].unseen).toBe(2);

  core.markOrphanAdSeen(core.orphanAds()[0].id);
  expect(core.tabCounts()["Orphan Ads"].unseen).toBe(1);

  core.markOrphanAdSeen(core.orphanAds()[1].id);
  expect(core.tabCounts()["Orphan Ads"].unseen).toBe(0);
});
