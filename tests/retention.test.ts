import { expect, test } from "vitest";
import { aFoundJobAd, createTestCore } from "./support/test-core";

const annaAndBoAtExample = aFoundJobAd({
  sourceId: "3000",
  employerName: "Example AB",
  contactPersons: [
    { name: "Anna Andersson", title: "Recruiter", email: "anna@example.se", phone: null },
    { name: "Bo Berg", title: "Tech lead", email: "bo@example.se", phone: null },
  ],
});

async function coreWithAnnaAndBo() {
  const testCore = createTestCore();
  testCore.jobAdSource.publish(annaAndBoAtExample);
  await testCore.core.runDaily();
  const contactNamed = (name: string) => {
    const everyContact = [
      ...testCore.core.adContacts(),
      ...testCore.core.followUp(),
      ...testCore.core.contactHistory(),
    ];
    const contact = everyContact.find((candidate) => candidate.name === name);
    if (contact === undefined) throw new Error(`No Contact named ${name}.`);
    return contact;
  };
  return { ...testCore, contactNamed };
}

test("untouched New Contacts are deleted after 30 days", async () => {
  const { core, clock, contactNamed } = await coreWithAnnaAndBo();
  const bo = contactNamed("Bo Berg");

  clock.advanceDays(20);
  core.savePastedProfile(bo.id, "Bo leads the frontend team.");
  clock.advanceDays(11);
  await core.runDaily();

  expect(core.adContacts().map((contact) => contact.name)).toEqual(["Bo Berg"]);
  expect(core.contactHistory()).toEqual([]);
});

test("six-month retention removes Contact Research and Pasted Profile but keeps name, company and Sent Messages", async () => {
  const { core, clock, contactNamed } = await coreWithAnnaAndBo();
  const anna = contactNamed("Anna Andersson");
  core.savePastedProfile(anna.id, "Anna has recruited developers for ten years.");
  await core.generateMessageDraft(anna.id);
  core.markSent(anna.id, { subject: "Frontend developer", body: "Hi Anna" });

  clock.advanceDays(170);
  await core.runDaily();
  expect(contactNamed("Anna Andersson").research).not.toEqual([]);

  clock.advanceDays(15);
  await core.runDaily();

  const kept = contactNamed("Anna Andersson");
  expect(kept).toMatchObject({ name: "Anna Andersson", companyName: "Example AB", status: "Follow Up", research: [] });
  expect(core.pastedProfile(anna.id)).toBeNull();
  expect(core.sentMessages(anna.id).map((message) => message.body)).toEqual(["Hi Anna"]);
});

test("six months without reply count from the last Sent Message, not from later drafts or Pasted Profiles", async () => {
  const { core, clock, contactNamed } = await coreWithAnnaAndBo();
  const anna = contactNamed("Anna Andersson");
  await core.generateMessageDraft(anna.id);
  core.markSent(anna.id, { subject: "Frontend developer", body: "Hi Anna" });

  clock.advanceDays(150);
  await core.runDaily();
  await core.generateMessageDraft(anna.id);
  core.savePastedProfile(anna.id, "Anna has recruited developers for ten years.");
  clock.advanceDays(35);
  await core.runDaily();

  expect(contactNamed("Anna Andersson").research).toEqual([]);
  expect(core.pastedProfile(anna.id)).toBeNull();
});

test("Replied Contacts are never deleted by retention", async () => {
  const { core, clock, contactNamed } = await coreWithAnnaAndBo();
  const anna = contactNamed("Anna Andersson");
  core.savePastedProfile(anna.id, "Anna has recruited developers for ten years.");
  core.markContacted(anna.id);
  core.markReplied(anna.id);
  const researchBefore = contactNamed("Anna Andersson").research;

  clock.advanceDays(800);
  await core.runDaily();

  expect(contactNamed("Anna Andersson")).toMatchObject({ status: "Replied", research: researchBefore });
  expect(core.pastedProfile(anna.id)).toBe("Anna has recruited developers for ten years.");
});
