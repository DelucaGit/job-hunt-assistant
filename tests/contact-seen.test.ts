import { expect, test } from "vitest";
import { aFoundJobAd, createTestCore } from "./support/test-core";

const anna = { name: "Anna Andersson", title: "Recruiter", email: "anna@example.se", phone: null };
const bertil = { name: "Bertil Berg", title: "Tech Lead", email: "bertil@other.se", phone: null };

type NamedContact = { id: number; name: string; isNew: boolean };

function idOf(contacts: NamedContact[], name: string): number {
  const contact = contacts.find((candidate) => candidate.name === name);
  if (contact === undefined) throw new Error(`No Contact named ${name}.`);
  return contact.id;
}

function newnessByName(contacts: NamedContact[]): Record<string, boolean> {
  return Object.fromEntries(contacts.map((contact) => [contact.name, contact.isNew]));
}

test("a Contact found by a Daily Run is new in its tab", async () => {
  const { core, jobAdSource } = createTestCore();
  jobAdSource.publish(aFoundJobAd({ sourceId: "1", employerName: "Example AB", contactPersons: [anna] }));
  await core.runDaily();

  expect(core.adContacts().map((contact) => contact.isNew)).toEqual([true]);
});

test("a Contact is no longer new once it is marked seen, while other Contacts stay new", async () => {
  const { core, jobAdSource } = createTestCore();
  jobAdSource.publish(aFoundJobAd({ sourceId: "1", employerName: "Example AB", contactPersons: [anna] }));
  jobAdSource.publish(aFoundJobAd({ sourceId: "2", employerName: "Other AB", contactPersons: [bertil] }));
  await core.runDaily();
  const annaId = idOf(core.adContacts(), "Anna Andersson");

  core.markContactSeen(annaId);

  expect(newnessByName(core.adContacts())).toEqual({ "Anna Andersson": false, "Bertil Berg": true });
});

test("the new counts of the contact tabs fall as Contacts are seen", async () => {
  const { core, jobAdSource } = createTestCore();
  jobAdSource.publish(aFoundJobAd({ sourceId: "1", employerName: "Example AB", contactPersons: [anna] }));
  jobAdSource.publish(aFoundJobAd({ sourceId: "2", employerName: "Other AB", contactPersons: [bertil] }));
  await core.runDaily();

  expect(core.newCounts()).toMatchObject({ followUp: 0, adContacts: 2, coldContacts: 0 });

  core.markContactSeen(idOf(core.adContacts(), "Bertil Berg"));

  expect(core.newCounts()).toMatchObject({ followUp: 0, adContacts: 1, coldContacts: 0 });
});

test("a seen Contact that becomes due for Follow Up is new again in the Follow Up tab", async () => {
  const { core, clock, jobAdSource } = createTestCore();
  jobAdSource.publish(aFoundJobAd({ sourceId: "1", employerName: "Example AB", contactPersons: [anna] }));
  await core.runDaily();
  const annaId = idOf(core.adContacts(), "Anna Andersson");
  core.markContactSeen(annaId);
  const draft = await core.generateMessageDraft(annaId);
  core.markSent(annaId, { subject: draft.subject, body: draft.body });

  clock.advanceDays(7);

  expect(core.followUp().map((contact) => [contact.name, contact.isNew])).toEqual([["Anna Andersson", true]]);
  expect(core.newCounts()).toMatchObject({ followUp: 1 });
});
