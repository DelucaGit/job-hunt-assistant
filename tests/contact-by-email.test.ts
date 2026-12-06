import { expect, test } from "vitest";
import type { ContactPerson } from "@/core";
import { aFoundJobAd, createTestCore } from "./support/test-core";
import type { TestCoreOptions } from "./support/test-core";

const anna: ContactPerson = { name: "Anna Andersson", title: "Recruiter", email: "anna@example.se", phone: null };
const bo: ContactPerson = { name: "Bo Berg", title: "Tech lead", email: null, phone: null };

async function anAdContact(person: ContactPerson, options?: TestCoreOptions) {
  const testCore = createTestCore(options);
  testCore.jobAdSource.publish(
    aFoundJobAd({ sourceId: "6000", title: "Frontend developer", employerName: "Example AB", contactPersons: [person] }),
  );
  await testCore.core.runDaily();
  const [contact] = testCore.core.adContacts();
  return { ...testCore, contact };
}

test("a New Contact with an email address can be contacted by Email", async () => {
  const { core, contact } = await anAdContact(anna);

  expect(core.emailRecipientOf(contact)).toBe("anna@example.se");
});

test("a Contact without an email address cannot be contacted by Email", async () => {
  const { core, contact } = await anAdContact(bo);

  expect(core.emailRecipientOf(contact)).toBeNull();
});

test("a Contacted Contact waiting for a reply cannot be contacted by Email again", async () => {
  const { core, contact } = await anAdContact(anna);
  core.markContacted(contact.id);

  const [contacted] = core.contactHistory();
  expect(contacted.status).toBe("Contacted");
  expect(core.emailRecipientOf(contacted)).toBeNull();
});

test("a Contact in Follow Up with an email address can be contacted by Email", async () => {
  const { core, clock, contact } = await anAdContact(anna);
  core.markContacted(contact.id);
  clock.advanceDays(7);

  const [followUp] = core.followUp();
  expect(followUp.status).toBe("Follow Up");
  expect(core.emailRecipientOf(followUp)).toBe("anna@example.se");
});

test("an Accepted Contact whose email address became known can be sent an Email instead of a LinkedIn Message", async () => {
  const { core, mailSender, contact } = await anAdContact(bo);
  const note = await core.generateMessageDraft(contact.id);
  core.markSent(contact.id, { subject: note.subject, body: note.body });
  const linkedInMessage = await core.markAccepted(contact.id);
  core.saveEmail(contact.id, "bo@example.se");

  const [accepted] = core.contactHistory();
  expect(accepted.status).toBe("Accepted");
  expect(core.emailRecipientOf(accepted)).toBe("bo@example.se");

  const email = await core.rewriteMessageDraft(contact.id, { currentDraft: linkedInMessage, channel: "Email" });
  await core.sendEmail(contact.id, { subject: email.subject, body: email.body });

  expect(mailSender.sentEmails.map(({ to }) => to)).toEqual(["bo@example.se"]);
  expect(core.sentMessages(contact.id).map(({ channel }) => channel)).toEqual(["Email", "Connection Note"]);
});

test("an Accepted Contact with no draft yet can have an Email written to contact them by Email", async () => {
  const { core, mailSender, messageWriter, contact } = await anAdContact(bo);
  const note = await core.generateMessageDraft(contact.id);
  core.markSent(contact.id, { subject: note.subject, body: note.body });
  core.saveEmail(contact.id, "bo@example.se");
  messageWriter.failWith(new Error("The writer is down."));
  await expect(core.markAccepted(contact.id)).rejects.toThrow();
  messageWriter.succeedAgain();
  expect(core.messageDraft(contact.id)).toBeNull();

  const email = await core.generateMessageDraft(contact.id, { channel: "Email" });
  await core.sendEmail(contact.id, { subject: email.subject, body: email.body });

  expect(email.channel).toBe("Email");
  expect(mailSender.sentEmails.map(({ to }) => to)).toEqual(["bo@example.se"]);
});

test("no Contact can be contacted by Email when Email sending is not set up", async () => {
  const { core, contact } = await anAdContact(anna, { emailSending: false });

  expect(core.emailRecipientOf(contact)).toBeNull();
});
