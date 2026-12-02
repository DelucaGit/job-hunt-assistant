import { expect, test } from "vitest";
import { aFoundJobAd, createTestCore } from "./support/test-core";

const recruiter = { name: "Anna Andersson", title: "Recruiter", email: "anna@example.se", phone: null };

async function aCoreWithOneAdContact() {
  const testCore = createTestCore();
  testCore.jobAdSource.publish(aFoundJobAd({ sourceId: "1", employerName: "Example AB", contactPersons: [recruiter] }));
  await testCore.core.runDaily();
  const [contact] = testCore.core.adContacts();
  return { ...testCore, contactId: contact.id };
}

test("a new Contact from a job ad is in Ad Contacts", async () => {
  const { core, contactId } = await aCoreWithOneAdContact();

  expect(core.contactTabOf(contactId)).toBe("Ad Contacts");
});

test("a Contact moves to History when contacted and to Follow Up when the wait is over", async () => {
  const { core, clock, contactId } = await aCoreWithOneAdContact();

  core.markContacted(contactId);
  expect(core.contactTabOf(contactId)).toBe("History");

  clock.advanceDays(7);
  expect(core.contactTabOf(contactId)).toBe("Follow Up");
});

test("an erased Contact is in no tab", async () => {
  const { core, contactId } = await aCoreWithOneAdContact();

  core.erase(contactId);

  expect(core.contactTabOf(contactId)).toBeNull();
});

test("an unknown Contact is in no tab", () => {
  const { core } = createTestCore();

  expect(core.contactTabOf(404)).toBeNull();
});

test("a Contact at a blocked company is in no tab", async () => {
  const { core, contactId } = await aCoreWithOneAdContact();

  core.blockCompany("Example AB");

  expect(core.contactTabOf(contactId)).toBeNull();
});
