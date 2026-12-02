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

function followUpTab(core: ReturnType<typeof createTestCore>["core"]) {
  return core.followUp().map((contact) => [contact.id, contact.status, contact.followUpReason]);
}

test("a Contact with no reply seven days after the last message moves to Follow Up", async () => {
  const { core, clock, contactId } = await sendFirstMessageTo({
    name: "Anna Andersson",
    title: "Recruiter",
    email: "anna@example.se",
    phone: null,
  });

  clock.advanceDays(6);
  expect(core.followUp()).toEqual([]);
  expect(core.contactHistory().map((contact) => contact.status)).toEqual(["Contacted"]);

  clock.advanceDays(1);
  expect(followUpTab(core)).toEqual([[contactId, "Follow Up", "No reply"]]);
  expect(core.adContacts()).toEqual([]);
  expect(core.contactHistory()).toEqual([]);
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
  expect(core.followUp()).toEqual([]);

  clock.advanceDays(1);
  expect(followUpTab(core)).toEqual([[contactId, "Follow Up", "Connection request not accepted"]]);
});

test("a Contact sent a Connection Note waits fourteen days for acceptance even when their email is known", async () => {
  const { core, clock, jobAdSource } = createTestCore();
  jobAdSource.publish(
    aJobAdNaming({ name: "Anna Andersson", title: "Recruiter", email: "anna@example.se", phone: null }),
  );
  await core.runDaily();
  const [anna] = core.adContacts();
  const emailDraft = await core.generateMessageDraft(anna.id);
  const note = await core.rewriteMessageDraft(anna.id, {
    currentDraft: { subject: emailDraft.subject, body: emailDraft.body },
    channel: "Connection Note",
  });
  core.markSent(anna.id, { subject: note.subject, body: note.body });

  clock.advanceDays(7);
  expect(core.followUp()).toEqual([]);

  clock.advanceDays(7);
  expect(followUpTab(core)).toEqual([[anna.id, "Follow Up", "Connection request not accepted"]]);
  const linkedInMessage = await core.markAccepted(anna.id);
  expect(linkedInMessage.channel).toBe("LinkedIn Message");
});

test("a Contact sent a LinkedIn Message waits seven days for a reply even without an email address", async () => {
  const { core, clock, jobAdSource } = createTestCore();
  jobAdSource.publish(aJobAdNaming({ name: "Bo Berg", title: "Tech lead", email: null, phone: null }));
  await core.runDaily();
  const [bo] = core.adContacts();
  const noteDraft = await core.generateMessageDraft(bo.id);
  const message = await core.rewriteMessageDraft(bo.id, {
    currentDraft: { subject: noteDraft.subject, body: noteDraft.body },
    channel: "LinkedIn Message",
  });
  core.markSent(bo.id, { subject: message.subject, body: message.body });

  clock.advanceDays(7);
  expect(followUpTab(core)).toEqual([[bo.id, "Follow Up", "No reply"]]);
  await expect(core.markAccepted(bo.id)).rejects.toThrow();
});

test("a Contact's Sent Messages are listed newest first", async () => {
  const { core, clock, jobAdSource } = createTestCore();
  jobAdSource.publish(
    aJobAdNaming({ name: "Anna Andersson", title: "Recruiter", email: "anna@example.se", phone: null }),
  );
  await core.runDaily();
  const [anna] = core.adContacts();
  const firstDraft = await core.generateMessageDraft(anna.id);
  core.markSent(anna.id, { subject: firstDraft.subject, body: "Hi Anna" });

  clock.advanceDays(7);
  expect(followUpTab(core)).toEqual([[anna.id, "Follow Up", "No reply"]]);
  const followUpDraft = await core.generateMessageDraft(anna.id);
  core.markSent(anna.id, { subject: followUpDraft.subject, body: "Following up" });

  expect(core.sentMessages(anna.id).map((message) => message.body)).toEqual(["Following up", "Hi Anna"]);
});
