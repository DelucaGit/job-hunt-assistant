import { expect, test } from "vitest";
import { aFoundJobAd, createTestCore } from "./support/test-core";

async function contactedContact() {
  const testCore = createTestCore();
  testCore.jobAdSource.publish(
    aFoundJobAd({
      sourceId: "4000",
      contactPersons: [{ name: "Anna Andersson", title: "Recruiter", email: "anna@example.se", phone: null }],
    }),
  );
  await testCore.core.runDaily();
  const [contact] = testCore.core.adContacts();
  testCore.core.markContacted(contact.id);
  return testCore;
}

test("History shows how many whole days have passed since each Contact's last status change", async () => {
  const { core, clock } = await contactedContact();
  expect(core.contactHistory().map((contact) => contact.daysSinceStatusChange)).toEqual([0]);

  clock.advanceHours(23);
  expect(core.contactHistory().map((contact) => contact.daysSinceStatusChange)).toEqual([0]);

  clock.advanceHours(1);
  clock.advanceDays(2);
  expect(core.contactHistory().map((contact) => contact.daysSinceStatusChange)).toEqual([3]);
});

test("Follow Up counts the days since the Contact was contacted, so the most overdue stands out", async () => {
  const { core, clock } = await contactedContact();
  clock.advanceDays(7);
  expect(core.followUp().map((contact) => contact.daysSinceStatusChange)).toEqual([7]);

  clock.advanceDays(8);
  expect(core.followUp().map((contact) => contact.daysSinceStatusChange)).toEqual([15]);
});
