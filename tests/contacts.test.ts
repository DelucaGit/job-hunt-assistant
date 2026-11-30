import { expect, test } from "vitest";
import { aFoundJobAd, createTestCore } from "./support/test-core";

function orphanAdsAt(count: number, firstNumber = 1) {
  return Array.from({ length: count }, (_, index) => {
    const number = firstNumber + index;
    return aFoundJobAd({ sourceId: `${number}`, title: `Developer ${number}`, employerName: `Company ${number} AB` });
  });
}

test("a Daily Run adds at most 10 new Contacts", async () => {
  const { core, jobAdSource, agent } = createTestCore();
  agent.findRecruiterForEveryJobAd();
  jobAdSource.publish(...orphanAdsAt(15));

  await core.runDaily();

  expect(core.adContacts()).toHaveLength(10);
  expect(core.orphanAds()).toHaveLength(5);
});

test("a Daily Run adds no new Contacts while more than 30 are New, but still adds Orphan Ads", async () => {
  const { core, jobAdSource, agent, clock } = createTestCore();
  agent.findRecruiterForEveryJobAd();
  jobAdSource.publish(...orphanAdsAt(31));
  for (let day = 0; day < 4; day++) {
    await core.runDaily();
    clock.advanceDays(1);
  }
  expect(core.adContacts()).toHaveLength(31);

  jobAdSource.publish(...orphanAdsAt(3, 100));
  await core.runDaily();

  expect(core.adContacts()).toHaveLength(31);
  expect(core.orphanAds().map((ad) => ad.title)).toEqual(["Developer 100", "Developer 101", "Developer 102"]);
});
