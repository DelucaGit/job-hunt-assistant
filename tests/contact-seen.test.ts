import { expect, test } from "vitest";
import { aFoundJobAd, createTestCore } from "./support/test-core";

const anna = { name: "Anna Andersson", title: "Recruiter", email: "anna@example.se", phone: null };
const bertil = { name: "Bertil Berg", title: "Tech Lead", email: "bertil@other.se", phone: null };

type NamedContact = { id: number; name: string; isUnseen: boolean };

function idOf(contacts: NamedContact[], name: string): number {
  const contact = contacts.find((candidate) => candidate.name === name);
  if (contact === undefined) throw new Error(`No Contact named ${name}.`);
  return contact.id;
}

function unseenOf(counts: Record<string, { unseen: number }>): Record<string, number> {
  return Object.fromEntries(Object.entries(counts).map(([tab, count]) => [tab, count.unseen]));
}

function unseenByName(contacts: NamedContact[]): Record<string, boolean> {
  return Object.fromEntries(contacts.map((contact) => [contact.name, contact.isUnseen]));
}

test("a Contact found by a Daily Run is Unseen in its tab", async () => {
  const { core, jobAdSource } = createTestCore();
  jobAdSource.publish(aFoundJobAd({ sourceId: "1", employerName: "Example AB", contactPersons: [anna] }));
  await core.runDaily();

  expect(core.adContacts().map((contact) => contact.isUnseen)).toEqual([true]);
});

test("a Contact is no longer Unseen once it is marked seen, while other Contacts stay Unseen", async () => {
  const { core, jobAdSource } = createTestCore();
  jobAdSource.publish(aFoundJobAd({ sourceId: "1", employerName: "Example AB", contactPersons: [anna] }));
  jobAdSource.publish(aFoundJobAd({ sourceId: "2", employerName: "Other AB", contactPersons: [bertil] }));
  await core.runDaily();
  const annaId = idOf(core.adContacts(), "Anna Andersson");

  core.markContactSeen(annaId);

  expect(unseenByName(core.adContacts())).toEqual({ "Anna Andersson": false, "Bertil Berg": true });
});

test("the Unseen counts of the contact tabs fall as Contacts are seen", async () => {
  const { core, jobAdSource } = createTestCore();
  jobAdSource.publish(aFoundJobAd({ sourceId: "1", employerName: "Example AB", contactPersons: [anna] }));
  jobAdSource.publish(aFoundJobAd({ sourceId: "2", employerName: "Other AB", contactPersons: [bertil] }));
  await core.runDaily();

  expect(unseenOf(core.tabCounts())).toMatchObject({ "Follow Up": 0, "Ad Contacts": 2, "Cold Contacts": 0 });

  core.markContactSeen(idOf(core.adContacts(), "Bertil Berg"));

  expect(unseenOf(core.tabCounts())).toMatchObject({ "Follow Up": 0, "Ad Contacts": 1, "Cold Contacts": 0 });
});

test("a seen Contact that becomes due for Follow Up is Unseen again in the Follow Up tab", async () => {
  const { core, clock, jobAdSource } = createTestCore();
  jobAdSource.publish(aFoundJobAd({ sourceId: "1", employerName: "Example AB", contactPersons: [anna] }));
  await core.runDaily();
  const annaId = idOf(core.adContacts(), "Anna Andersson");
  core.markContactSeen(annaId);
  const draft = await core.generateMessageDraft(annaId);
  core.markSent(annaId, { subject: draft.subject, body: draft.body });

  clock.advanceDays(7);

  expect(core.followUp().map((contact) => [contact.name, contact.isUnseen])).toEqual([["Anna Andersson", true]]);
  expect(core.tabCounts()["Follow Up"].unseen).toBe(1);
});
