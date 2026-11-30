import { expect, test } from "vitest";
import type { ContactPerson } from "@/core";
import { aFoundJobAd, createTestCore } from "./support/test-core";

function aJobAdNaming(person: ContactPerson) {
  return aFoundJobAd({ sourceId: "3000", title: "Frontend developer", employerName: "Example AB", contactPersons: [person] });
}

async function sendFirstMessageTo(person: ContactPerson) {
  const testCore = createTestCore();
  testCore.jobAdSource.publish(aJobAdNaming(person));
  await testCore.core.runDaily();
  const [contact] = testCore.core.adContacts();
  const draft = await testCore.core.generateMessageDraft(contact.id);
  testCore.core.markSent(contact.id, { subject: draft.subject, body: draft.body });
  return { ...testCore, contactId: contact.id };
}

test("a Contact with no reply seven days after the last message moves to Follow Up", async () => {
  const { core, clock, contactId } = await sendFirstMessageTo({
    name: "Anna Andersson",
    title: "Recruiter",
    email: "anna@example.se",
    phone: null,
  });

  clock.advanceDays(6);
  expect(core.adContacts()).toEqual([]);
  expect(core.contactHistory().map((contact) => contact.status)).toEqual(["Contacted"]);

  clock.advanceDays(1);
  expect(core.adContacts().map((contact) => [contact.id, contact.status, contact.followUpReason])).toEqual([
    [contactId, "Follow Up", "No reply"],
  ]);
});

test("a Contact whose connection request is unaccepted after fourteen days moves to Follow Up", async () => {
  const { core, clock, contactId } = await sendFirstMessageTo({
    name: "Bo Berg",
    title: "Tech lead",
    email: null,
    phone: null,
  });
  expect(core.sentMessages(contactId).map((message) => message.channel)).toEqual(["Connection Note"]);

  clock.advanceDays(13);
  expect(core.adContacts()).toEqual([]);

  clock.advanceDays(1);
  expect(core.adContacts().map((contact) => [contact.id, contact.status, contact.followUpReason])).toEqual([
    [contactId, "Follow Up", "Connection request not accepted"],
  ]);
});
