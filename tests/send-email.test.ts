import { expect, test } from "vitest";
import { SendingAccountNotSetUpError } from "@/core";
import type { ContactPerson } from "@/core";
import { aFoundJobAd, createTestCore } from "./support/test-core";

const anna: ContactPerson = { name: "Anna Andersson", title: "Recruiter", email: "anna@example.se", phone: null };

async function aContactWithADraft(person: ContactPerson, testCore = createTestCore()) {
  testCore.jobAdSource.publish(
    aFoundJobAd({ sourceId: "5000", title: "Frontend developer", employerName: "Example AB", contactPersons: [person] }),
  );
  await testCore.core.runDaily();
  const [contact] = testCore.core.adContacts();
  const draft = await testCore.core.generateMessageDraft(contact.id);
  return { ...testCore, contactId: contact.id, draft };
}

test("sending an Email sends the edited text to the Contact and records it as a Sent Message", async () => {
  const { core, mailSender, contactId } = await aContactWithADraft(anna);

  await core.sendEmail(contactId, { subject: "Frontend role at Example AB", body: "Hi Anna, my own words." });

  expect(mailSender.sentEmails).toEqual([
    { to: "anna@example.se", subject: "Frontend role at Example AB", body: "Hi Anna, my own words." },
  ]);
  expect(core.sentMessages(contactId).map(({ channel, subject, body }) => ({ channel, subject, body }))).toEqual([
    { channel: "Email", subject: "Frontend role at Example AB", body: "Hi Anna, my own words." },
  ]);
  expect(core.contactHistory().map((contact) => [contact.id, contact.status])).toEqual([[contactId, "Contacted"]]);
});

test("sending is refused for a Connection Note or LinkedIn Message draft", async () => {
  const { core, mailSender, contactId, draft } = await aContactWithADraft(anna);

  for (const channel of ["Connection Note", "LinkedIn Message"] as const) {
    const rewritten = await core.rewriteMessageDraft(contactId, { currentDraft: draft, channel });
    await expect(core.sendEmail(contactId, { subject: rewritten.subject, body: rewritten.body })).rejects.toThrow();
  }

  expect(mailSender.sentEmails).toEqual([]);
  expect(core.sentMessages(contactId)).toEqual([]);
  expect(core.adContacts().map((contact) => contact.status)).toEqual(["New"]);
});

test("sending is refused for a Contact without an email address", async () => {
  const bo: ContactPerson = { name: "Bo Berg", title: "Tech lead", email: null, phone: null };
  const { core, mailSender, contactId, draft } = await aContactWithADraft(bo);
  const emailDraft = await core.rewriteMessageDraft(contactId, { currentDraft: draft, channel: "Email" });

  await expect(core.sendEmail(contactId, { subject: emailDraft.subject, body: emailDraft.body })).rejects.toThrow();

  expect(mailSender.sentEmails).toEqual([]);
  expect(core.sentMessages(contactId)).toEqual([]);
});
test("a Contact in Follow Up moves on after a sent follow-up Email", async () => {
  const { core, clock, contactId, draft } = await aContactWithADraft(anna);
  await core.sendEmail(contactId, { subject: draft.subject, body: draft.body });
  clock.advanceDays(7);
  expect(core.followUp().map((contact) => [contact.id, contact.status])).toEqual([[contactId, "Follow Up"]]);

  const followUpDraft = await core.generateMessageDraft(contactId);
  await core.sendEmail(contactId, { subject: followUpDraft.subject, body: "Hi again Anna, a short nudge." });

  expect(core.followUp()).toEqual([]);
  expect(core.contactHistory().map((contact) => [contact.id, contact.status])).toEqual([[contactId, "Contacted"]]);
  expect(core.sentMessages(contactId).map((message) => message.body)).toEqual([
    "Hi again Anna, a short nudge.",
    draft.body,
  ]);
});

test("an Email sent from the app teaches the next Message Draft the user's voice", async () => {
  const { core, jobAdSource, messageWriter } = createTestCore();
  jobAdSource.publish(
    aFoundJobAd({
      sourceId: "5001",
      employerName: "Example AB",
      contactPersons: [anna, { name: "Cecilia Carlsson", title: "CTO", email: "cecilia@example.se", phone: null }],
    }),
  );
  await core.runDaily();
  const [first, second] = core.adContacts();
  const draft = await core.generateMessageDraft(first.id);
  await core.sendEmail(first.id, { subject: draft.subject, body: "Hej! Written entirely in my own voice." });

  await core.generateMessageDraft(second.id);

  expect(messageWriter.requests.at(-1)?.voiceExamples?.map((example) => example.text)).toEqual([
    "Hej! Written entirely in my own voice.",
  ]);
});

test("without a mail sender, Email sending is unavailable and I've sent it still works", async () => {
  const { core, contactId, draft } = await aContactWithADraft(anna, createTestCore({ emailSending: false }));

  expect(core.emailSendingAvailable()).toBe(false);
  await expect(core.sendEmail(contactId, { subject: draft.subject, body: draft.body })).rejects.toBeInstanceOf(
    SendingAccountNotSetUpError,
  );
  expect(core.sentMessages(contactId)).toEqual([]);

  core.markSent(contactId, { subject: draft.subject, body: draft.body });
  expect(core.sentMessages(contactId).map((message) => message.channel)).toEqual(["Email"]);
  expect(core.contactHistory().map((contact) => [contact.id, contact.status])).toEqual([[contactId, "Contacted"]]);
});

test("with a mail sender, Email sending is available", () => {
  const { core } = createTestCore();

  expect(core.emailSendingAvailable()).toBe(true);
});