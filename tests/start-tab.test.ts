import { expect, test } from "vitest";
import { aFoundJobAd, createTestCore } from "./support/test-core";

async function aCoreWithOneAdContact() {
  const testCore = createTestCore();
  testCore.jobAdSource.publish(
    aFoundJobAd({
      sourceId: "4000",
      title: "Frontend developer",
      contactPersons: [{ name: "Anna Andersson", title: "Recruiter", email: "anna@example.se", phone: null }],
    }),
  );
  await testCore.core.runDaily();
  const [contact] = testCore.core.adContacts();
  return { ...testCore, contactId: contact.id };
}

test("the start tab is Ad Contacts when no Contact needs a Follow Up", async () => {
  const { core } = await aCoreWithOneAdContact();

  expect(core.startTab()).toBe("Ad Contacts");
});

test("the start tab is Follow Up when a Contact needs a Follow Up", async () => {
  const { core, clock, contactId } = await aCoreWithOneAdContact();
  const draft = await core.generateMessageDraft(contactId);
  core.markSent(contactId, { subject: draft.subject, body: draft.body });

  clock.advanceDays(6);
  expect(core.startTab()).toBe("Ad Contacts");

  clock.advanceDays(1);
  expect(core.startTab()).toBe("Follow Up");
});
