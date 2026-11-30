import { expect, test } from "vitest";
import { aFoundJobAd, createTestCore } from "./support/test-core";

const annaAtExample = aFoundJobAd({
  sourceId: "2000",
  title: "Frontend developer",
  employerName: "Example AB",
  contactPersons: [{ name: "Anna Andersson", title: "Recruiter", email: "anna@example.se", phone: null }],
});

test("a Dismissed Contact found again by a later Daily Run does not reappear", async () => {
  const { core, jobAdSource } = createTestCore();
  jobAdSource.publish(annaAtExample);
  await core.runDaily();
  const [anna] = core.adContacts();

  core.dismiss(anna.id);
  await core.runDaily();

  expect(core.adContacts()).toEqual([]);
  expect(core.contactHistory()).toEqual([]);
});

test("an erased person found again does not reappear and their data is gone", async () => {
  const { core, jobAdSource } = createTestCore();
  jobAdSource.publish(annaAtExample);
  await core.runDaily();
  const [anna] = core.adContacts();
  core.markContacted(anna.id);

  core.erase(anna.id);
  jobAdSource.publish(
    aFoundJobAd({
      sourceId: "2001",
      title: "Backend developer",
      employerName: "Example AB",
      contactPersons: [{ name: "Anna  Andersson", title: null, email: null, phone: "0470-123 45" }],
    }),
  );
  await core.runDaily();

  expect(core.adContacts()).toEqual([]);
  expect(core.contactHistory()).toEqual([]);
});
