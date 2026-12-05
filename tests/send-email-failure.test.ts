import { expect, test } from "vitest";
import type { ContactPerson } from "@/core";
import { aFoundJobAd, createTestCore } from "./support/test-core";

const anna: ContactPerson = { name: "Anna Andersson", title: "Recruiter", email: "anna@example.se", phone: null };

async function aContactWithADraft() {
  const testCore = createTestCore();
  testCore.jobAdSource.publish(
    aFoundJobAd({ sourceId: "6000", title: "Frontend developer", employerName: "Example AB", contactPersons: [anna] }),
  );
  await testCore.core.runDaily();
  const [contact] = testCore.core.adContacts();
  const draft = await testCore.core.generateMessageDraft(contact.id);
  return { ...testCore, contactId: contact.id, draft };
}

test("a failed send records no Sent Message and leaves the Contact as it was", async () => {
  const { core, mailSender, clock, contactId } = await aContactWithADraft();
  const before = core.adContacts();
  clock.advanceDays(1);
  mailSender.failWith(new Error("Connection timed out"));

  await expect(core.sendEmail(contactId, { subject: "Edited subject", body: "Edited body" })).rejects.toThrow();

  expect(core.sentMessages(contactId)).toEqual([]);
  expect(core.adContacts()).toEqual(before);
  expect(core.contactHistory()).toEqual([]);
});

test("a failed send does not count as activity on the Contact", async () => {
  const { core, mailSender, clock, contactId } = await aContactWithADraft();
  clock.advanceDays(20);
  mailSender.failWith(new Error("Connection timed out"));
  await expect(core.sendEmail(contactId, { subject: "Edited subject", body: "Edited body" })).rejects.toThrow();

  clock.advanceDays(11);
  await core.runDaily();

  expect(core.adContacts()).toEqual([]);
});

test("after a failed send the same Email can be sent again", async () => {
  const { core, mailSender, contactId } = await aContactWithADraft();
  mailSender.failWith(new Error("Connection timed out"));
  await expect(core.sendEmail(contactId, { subject: "Edited subject", body: "Edited body" })).rejects.toThrow();

  mailSender.succeedAgain();
  await core.sendEmail(contactId, { subject: "Edited subject", body: "Edited body" });

  expect(core.sentMessages(contactId).map(({ subject, body }) => ({ subject, body }))).toEqual([
    { subject: "Edited subject", body: "Edited body" },
  ]);
  expect(core.contactHistory().map((contact) => contact.status)).toEqual(["Contacted"]);
});
