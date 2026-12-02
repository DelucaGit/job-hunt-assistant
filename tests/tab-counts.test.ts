import { expect, test } from "vitest";
import { aFoundJobAd, createTestCore } from "./support/test-core";

const recruiter = { name: "Anna Andersson", title: "Recruiter", email: "anna@example.se", phone: null };

function totalsOf(counts: Record<string, { total: number }>): Record<string, number> {
  return Object.fromEntries(Object.entries(counts).map(([tab, count]) => [tab, count.total]));
}

test("tab counts are zero before the first Daily Run", () => {
  const { core } = createTestCore();

  expect(core.tabCounts()).toEqual({
    "Follow Up": { total: 0, unseen: 0 },
    "Ad Contacts": { total: 0, unseen: 0 },
    "Cold Contacts": { total: 0, unseen: 0 },
    "Orphan Ads": { total: 0, unseen: 0 },
  });
});

test("tab counts give the total and the Unseen count of each tab", async () => {
  const { core, jobAdSource } = createTestCore();
  jobAdSource.publish(aFoundJobAd({ sourceId: "1", employerName: "Example AB", contactPersons: [recruiter] }));
  jobAdSource.publish(aFoundJobAd({ sourceId: "2", employerName: "Quiet AB", contactPersons: [] }));
  await core.runDaily();

  core.markContactSeen(core.adContacts()[0].id);

  expect(core.tabCounts()).toEqual({
    "Follow Up": { total: 0, unseen: 0 },
    "Ad Contacts": { total: 1, unseen: 0 },
    "Cold Contacts": { total: 0, unseen: 0 },
    "Orphan Ads": { total: 1, unseen: 1 },
  });
});

test("tab counts follow a Daily Run, a status change and the passing of time", async () => {
  const { core, clock, jobAdSource } = createTestCore();
  jobAdSource.publish(aFoundJobAd({ sourceId: "1", employerName: "Example AB", contactPersons: [recruiter] }));
  jobAdSource.publish(aFoundJobAd({ sourceId: "2", employerName: "Quiet AB", contactPersons: [] }));
  await core.runDaily();

  expect(totalsOf(core.tabCounts())).toEqual({ "Follow Up": 0, "Ad Contacts": 1, "Cold Contacts": 0, "Orphan Ads": 1 });

  const [anna] = core.adContacts();
  core.markContacted(anna.id);
  expect(totalsOf(core.tabCounts())).toEqual({ "Follow Up": 0, "Ad Contacts": 0, "Cold Contacts": 0, "Orphan Ads": 1 });

  clock.advanceDays(7);
  expect(totalsOf(core.tabCounts())).toEqual({ "Follow Up": 1, "Ad Contacts": 0, "Cold Contacts": 0, "Orphan Ads": 1 });
});

test("tab counts leave out blocked companies", async () => {
  const { core, jobAdSource } = createTestCore();
  jobAdSource.publish(aFoundJobAd({ sourceId: "1", employerName: "Example AB", contactPersons: [recruiter] }));
  jobAdSource.publish(aFoundJobAd({ sourceId: "2", employerName: "Blocked AB", contactPersons: [] }));
  await core.runDaily();

  core.blockCompany("Blocked AB");
  core.blockCompany("Example AB");

  expect(totalsOf(core.tabCounts())).toEqual({ "Follow Up": 0, "Ad Contacts": 0, "Cold Contacts": 0, "Orphan Ads": 0 });
});
