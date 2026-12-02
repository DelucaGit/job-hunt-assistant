import { expect, test } from "vitest";
import { aFoundJobAd, createTestCore } from "./support/test-core";

const recruiter = { name: "Anna Andersson", title: "Recruiter", email: "anna@example.se", phone: null };

test("tab counts are zero before the first Daily Run", () => {
  const { core } = createTestCore();

  expect(core.tabCounts()).toEqual({ followUp: 0, adContacts: 0, coldContacts: 0, orphanAds: 0 });
});

test("tab counts follow a Daily Run, a status change and the passing of time", async () => {
  const { core, clock, jobAdSource } = createTestCore();
  jobAdSource.publish(aFoundJobAd({ sourceId: "1", employerName: "Example AB", contactPersons: [recruiter] }));
  jobAdSource.publish(aFoundJobAd({ sourceId: "2", employerName: "Quiet AB", contactPersons: [] }));
  await core.runDaily();

  expect(core.tabCounts()).toEqual({ followUp: 0, adContacts: 1, coldContacts: 0, orphanAds: 1 });

  const [anna] = core.adContacts();
  core.markContacted(anna.id);
  expect(core.tabCounts()).toEqual({ followUp: 0, adContacts: 0, coldContacts: 0, orphanAds: 1 });

  clock.advanceDays(7);
  expect(core.tabCounts()).toEqual({ followUp: 1, adContacts: 0, coldContacts: 0, orphanAds: 1 });
});

test("tab counts leave out blocked companies", async () => {
  const { core, jobAdSource } = createTestCore();
  jobAdSource.publish(aFoundJobAd({ sourceId: "1", employerName: "Example AB", contactPersons: [recruiter] }));
  jobAdSource.publish(aFoundJobAd({ sourceId: "2", employerName: "Blocked AB", contactPersons: [] }));
  await core.runDaily();

  core.blockCompany("Blocked AB");
  core.blockCompany("Example AB");

  expect(core.tabCounts()).toEqual({ followUp: 0, adContacts: 0, coldContacts: 0, orphanAds: 0 });
});
