import { expect, test } from "vitest";
import {
  EmailRejectedError,
  EmailSentButNotRecordedError,
  MailServerUnreachableError,
  SendingAccountRejectedError,
} from "@/core";
import type { ContactPerson } from "@/core";
import { sendFailureLogLine, sendFailureMessage } from "../app/message-draft/send-failure";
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

test("an Email that went out but could not be recorded is reported as sent, not as failed", async () => {
  const { core, mailSender, contactId, failRecordingSentMessages } = await aContactWithADraft();
  failRecordingSentMessages();

  const failure = await core.sendEmail(contactId, { subject: "Edited subject", body: "Edited body" }).then(
    () => expect.unreachable("recording the Sent Message should have failed"),
    (rejection: unknown) => rejection,
  );

  expect(failure).toBeInstanceOf(EmailSentButNotRecordedError);
  expect(mailSender.sentEmails).toHaveLength(1);
  expect(sendFailureMessage(failure)).toBe(
    "The Email was sent, but the app could not save it. Do not send it again: press \"I've sent it\" to save it.",
  );
});

async function theFailureMessageWhenSendingFailsWith(error: Error) {
  const { core, mailSender, contactId } = await aContactWithADraft();
  mailSender.failWith(error);
  const failure = await core.sendEmail(contactId, { subject: "Edited subject", body: "Edited body" }).then(
    () => expect.unreachable("the send should have failed"),
    (rejection: unknown) => rejection,
  );
  return sendFailureMessage(failure);
}

test("when the Sending Account login is rejected, the message hints at the app password", async () => {
  const message = await theFailureMessageWhenSendingFailsWith(new SendingAccountRejectedError());

  expect(message).toBe(
    "The Email was not sent: Gmail did not accept the app password. It may be wrong, or revoked after a Google password change.",
  );
});

test("any other send failure gives a short message without the error's details", async () => {
  const message = await theFailureMessageWhenSendingFailsWith(
    new Error("Invalid login: user=me@gmail.com pass=abcd efgh ijkl mnop"),
  );

  expect(message).toBe("The Email was not sent. Try again.");
});

test("when Gmail cannot be reached, the message says so", async () => {
  const message = await theFailureMessageWhenSendingFailsWith(new MailServerUnreachableError({ code: "ETIMEDOUT" }));

  expect(message).toBe(
    "The Email was not sent: Gmail could not be reached. Check the internet connection and try again.",
  );
});

test("when Gmail refuses the message, the message names its SMTP code", async () => {
  const message = await theFailureMessageWhenSendingFailsWith(
    new EmailRejectedError({ code: "EENVELOPE", responseCode: 550 }),
  );

  expect(message).toBe("The Email was not sent: Gmail refused it (SMTP 550). Check the email address and try again.");
});

test("the log line for a failed send names the error and its codes but never any text", () => {
  expect(sendFailureLogLine(new SendingAccountRejectedError({ code: "EAUTH", responseCode: 535 }))).toBe(
    "Sending the Email failed: SendingAccountRejectedError code=EAUTH responseCode=535",
  );
  expect(sendFailureLogLine(new Error("Invalid login: user=me@gmail.com pass=abcd efgh ijkl mnop"))).toBe(
    "Sending the Email failed: Error code=none responseCode=none",
  );
});
