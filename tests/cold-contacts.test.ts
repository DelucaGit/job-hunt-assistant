import { expect, test } from "vitest";
import { aFoundJobAd, createTestCore } from "./support/test-core";

function orphanAdsAt(count: number) {
  return Array.from({ length: count }, (_, index) =>
    aFoundJobAd({ sourceId: `${index + 1}`, title: `Developer ${index + 1}`, employerName: `Hiring ${index + 1} AB` }),
  );
}

function employersInVaxjo(count: number) {
  return Array.from({ length: count }, (_, index) => ({
    name: `Växjö Software ${index + 1}`,
    location: "Växjö",
    remote: false,
  }));
}

test("Ad Contacts fill the daily limit before Cold Contacts at Target Companies", async () => {
  const { core, jobAdSource, agent } = createTestCore();
  agent.findRecruiterForEveryJobAd();
  agent.findColdContactAtEveryCompany();
  agent.listEmployers(...employersInVaxjo(5));
  jobAdSource.publish(...orphanAdsAt(8));

  await core.runDaily();

  expect(core.adContacts()).toHaveLength(8);
  expect(core.coldContacts()).toHaveLength(2);
});

test("a Cold Contact has no Job Ads", async () => {
  const { core, agent } = createTestCore();
  agent.findColdContactAtEveryCompany();
  agent.listEmployers(...employersInVaxjo(1));

  await core.runDaily();

  expect(core.coldContacts().map((contact) => contact.jobAds)).toEqual([[]]);
});

test("a Dismissed Cold Contact found again at the same Target Company does not reappear", async () => {
  const { core, agent, clock } = createTestCore();
  agent.findColdContactAtEveryCompany();
  agent.listEmployers(...employersInVaxjo(1));
  await core.runDaily();
  const [manager] = core.coldContacts();

  core.dismiss(manager.id);
  clock.advanceDays(60);
  await core.runDaily();

  expect(core.coldContacts()).toEqual([]);
});

test("nothing from a Blocked Company appears in any tab", async () => {
  const { core, jobAdSource, agent } = createTestCore();
  agent.findColdContactAtEveryCompany();
  jobAdSource.publish(
    aFoundJobAd({
      sourceId: "1",
      title: "Frontend developer",
      employerName: "Blocked Example AB",
      contactPersons: [{ name: "Anna Andersson", title: "Recruiter", email: null, phone: null }],
    }),
    aFoundJobAd({ sourceId: "2", title: "Backend developer", employerName: "Blocked Example AB" }),
  );
  await core.runDaily();
  core.markContacted(core.adContacts()[0].id);
  expect(core.orphanAds()).toHaveLength(1);
  expect(core.coldContacts()).toHaveLength(1);

  core.blockCompany("Blocked Example");

  expect(core.orphanAds()).toEqual([]);
  expect(core.adContacts()).toEqual([]);
  expect(core.coldContacts()).toEqual([]);
  expect(core.contactHistory()).toEqual([]);
});
