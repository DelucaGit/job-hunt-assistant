import { expect, test } from "vitest";
import { aFoundJobAd, createTestCore } from "./support/test-core";

test("History lists the most recent status change first", async () => {
  const { core, clock, jobAdSource } = createTestCore();
  jobAdSource.publish(
    aFoundJobAd({
      sourceId: "4000",
      title: "Frontend developer",
      employerName: "Example AB",
      contactPersons: [
        { name: "Anna Andersson", title: "Recruiter", email: "anna@example.se", phone: null },
        { name: "Bo Berg", title: "Tech lead", email: "bo@example.se", phone: null },
        { name: "Cecilia Carlsson", title: "CTO", email: "cecilia@example.se", phone: null },
      ],
    }),
  );
  await core.runDaily();
  const [anna, bo, cecilia] = ["Anna Andersson", "Bo Berg", "Cecilia Carlsson"].map(
    (name) => core.adContacts().find((contact) => contact.name === name)?.id ?? -1,
  );

  core.markContacted(anna);
  clock.advanceDays(1);
  core.markContacted(bo);
  clock.advanceDays(1);
  core.markContacted(cecilia);
  clock.advanceDays(1);
  core.markReplied(anna);

  expect(core.contactHistory().map((contact) => [contact.name, contact.status])).toEqual([
    ["Anna Andersson", "Replied"],
    ["Cecilia Carlsson", "Contacted"],
    ["Bo Berg", "Contacted"],
  ]);
});
