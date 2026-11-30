import { expect, test } from "vitest";
import { aFoundJobAd, createTestCore } from "./support/test-core";

test("the same Platsbanken ad found by two Daily Runs is one Orphan Ad", async () => {
  const { core, jobAdSource } = createTestCore();
  jobAdSource.publish(aFoundJobAd({ sourceId: "31389343", title: "Frontend developer" }));

  await core.runDaily();
  await core.runDaily();

  expect(core.orphanAds().map((ad) => ad.title)).toEqual(["Frontend developer"]);
});

test("the same Job Ad from Platsbanken and a career page becomes one Job Ad keeping the contact person", async () => {
  const { core, jobAdSource, careerPageSource } = createTestCore();
  jobAdSource.publish(
    aFoundJobAd({ sourceId: "31389343", title: "Frontend developer", employerName: "Example Aktiebolag (publ)" }),
  );
  careerPageSource.publish(
    aFoundJobAd({
      sourceId: "https://example.se/careers/frontend",
      title: "Frontend Developer, Växjö",
      employerName: "Example",
      adUrl: "https://example.se/careers/frontend",
      contactPersons: [{ name: "Anna Andersson", title: "Recruiter", email: "anna@example.se", phone: null }],
    }),
  );

  await core.runDaily();

  expect(core.orphanAds()).toEqual([]);
  const [anna] = core.adContacts();
  expect(anna.name).toBe("Anna Andersson");
  expect(anna.jobAds.map((jobAd) => jobAd.adUrl)).toEqual(["https://example.se/careers/frontend"]);
});

test.each(["that was removed", "past its closing date"] as const)(
  "a Closed Ad %s leaves the tabs and its Contact becomes a Cold Contact",
  async (ending) => {
    const { core, jobAdSource, clock } = createTestCore();
    jobAdSource.publish(
      aFoundJobAd({
        sourceId: "1",
        title: "Frontend developer",
        closesAt: "2026-12-10T23:59:59",
        contactPersons: [{ name: "Anna Andersson", title: "Recruiter", email: null, phone: null }],
      }),
      aFoundJobAd({ sourceId: "2", title: "Backend developer", closesAt: "2026-12-10T23:59:59" }),
    );
    await core.runDaily();

    if (ending === "that was removed") {
      jobAdSource.withdraw("1");
      jobAdSource.withdraw("2");
      clock.advanceDays(1);
    } else {
      clock.advanceDays(10);
    }
    await core.runDaily();

    expect(core.orphanAds()).toEqual([]);
    expect(core.adContacts()).toEqual([]);
    expect(core.coldContacts().map((contact) => contact.name)).toEqual(["Anna Andersson"]);
  },
);
