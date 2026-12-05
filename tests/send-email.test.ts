import { expect, test } from "vitest";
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
