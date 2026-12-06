import { expect, test } from "vitest";
import { aFoundJobAd, aJobAdDraft, createTestCore } from "./support/test-core";

test("an Orphan Ad found by a Daily Run can be opened by its id, with its full text and facts", async () => {
  const { core, jobAdSource } = createTestCore();
  const description = "Om jobbet\n\nVi söker en frontendutvecklare.\nDu kan React.";
  jobAdSource.publish(
    aFoundJobAd({
      sourceId: "1",
      title: "Frontend developer",
      employerName: "Example AB",
      location: "Växjö",
      remote: true,
      requiresExperience: false,
      closesAt: "2026-12-20T23:59:59",
      description,
    }),
  );
  await core.runDaily();
  const [listed] = core.orphanAds();

  expect(core.orphanAd(listed.id)).toMatchObject({
    id: listed.id,
    title: "Frontend developer",
    employerName: "Example AB",
    location: "Växjö",
    remote: true,
    requiresExperience: false,
    publishedAt: "2026-11-30T09:00:00",
    closesAt: "2026-12-20T23:59:59",
    description,
    isUnseen: true,
  });
});

test("an Orphan Ad without stored text can be opened, and has no text", async () => {
  const { core, jobAdSource } = createTestCore();
  jobAdSource.publish(aFoundJobAd({ sourceId: "1", title: "Frontend developer", description: null }));
  await core.runDaily();
  const [listed] = core.orphanAds();

  expect(core.orphanAd(listed.id)).toMatchObject({ title: "Frontend developer", description: null });
});

test("an unknown id gives no Orphan Ad", async () => {
  const { core, jobAdSource } = createTestCore();
  jobAdSource.publish(aFoundJobAd({ sourceId: "1" }));
  await core.runDaily();
  const [listed] = core.orphanAds();

  expect(core.orphanAd(listed.id + 1000)).toBeNull();
});

test("a Job Ad added by hand can be opened as an Orphan Ad right after adding it", () => {
  const { core } = createTestCore();

  const landing = core.addJobAd(aJobAdDraft({ title: "Fullstackutvecklare", description: "Rad ett.\nRad två." }));

  expect(core.orphanAd(landing.jobAdId)).toMatchObject({
    title: "Fullstackutvecklare",
    source: "manual",
    description: "Rad ett.\nRad två.",
  });
});

test("a Job Ad that got a Contact can no longer be opened as an Orphan Ad", async () => {
  const { core, agent } = createTestCore();
  const { jobAdId } = core.addJobAd(aJobAdDraft({ title: "Fullstackutvecklare" }));
  expect(core.orphanAd(jobAdId)).not.toBeNull();

  agent.findRecruiterForEveryJobAd();
  await core.completeContactWork(jobAdId);

  expect(core.orphanAd(jobAdId)).toBeNull();
});

test("a Job Ad merged into another Job Ad can no longer be opened as an Orphan Ad", async () => {
  const { core, jobAdSource } = createTestCore();
  jobAdSource.publish(aFoundJobAd({ title: "Fullstackutvecklare", employerName: "E-hälsomyndigheten" }));
  await core.runDaily();
  const [platsbankenAd] = core.orphanAds();

  core.addJobAd(
    aJobAdDraft({
      title: "Fullstackutvecklare",
      contactPersons: [{ name: "Klara Edrén", title: "Konsultmäklare", email: null, phone: null }],
    }),
  );

  expect(core.orphanAd(platsbankenAd.id)).toBeNull();
});
