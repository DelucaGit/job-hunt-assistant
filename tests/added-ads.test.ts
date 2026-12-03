import { expect, test } from "vitest";
import { InvalidJobAdError } from "@/core";
import { aFoundJobAd, aJobAdDraft, createTestCore } from "./support/test-core";

const adUrl = "https://upgraded.se/konsultuppdrag/7-10-st-fullstackutvecklare/";

test("reading a job ad page gives the ad to review before adding it", async () => {
  const { core, agent } = createTestCore();
  const draft = aJobAdDraft();
  agent.servePage(adUrl, { outcome: "job-ad", draft });

  expect(await core.readJobAdPage(adUrl)).toEqual({ outcome: "job-ad", draft });
  expect(core.orphanAds()).toEqual([]);
});

test("an added ad that names nobody becomes a seen Orphan Ad, and you land on it", async () => {
  const { core } = createTestCore();

  const landing = core.addJobAd(aJobAdDraft({ title: "Fullstackutvecklare" }));

  const [orphanAd] = core.orphanAds();
  expect(orphanAd).toMatchObject({ title: "Fullstackutvecklare", source: "manual", isUnseen: false });
  expect(landing).toEqual({ tab: "Orphan Ads", jobAdId: orphanAd.id });
  expect(core.tabCounts()["Orphan Ads"]).toEqual({ total: 1, unseen: 0 });
});

const klara = { name: "Klara Edrén", title: "Konsultmäklare, Upgraded", email: "klara.edren@upgraded.se", phone: null };

test("a person named in an added ad becomes a seen Ad Contact, and you land on them", async () => {
  const { core } = createTestCore();

  const landing = core.addJobAd(aJobAdDraft({ contactPersons: [klara] }));

  const [contact] = core.adContacts();
  expect(contact).toMatchObject({
    name: "Klara Edrén",
    title: "Konsultmäklare, Upgraded",
    companyName: "E-hälsomyndigheten",
    isUnseen: false,
  });
  expect(contact.jobAds.map((jobAd) => jobAd.source)).toEqual(["manual"]);
  expect(landing).toEqual({ tab: "Ad Contacts", contactId: contact.id, jobAdId: contact.jobAds[0].id });
  expect(core.orphanAds()).toEqual([]);
});

test("the contact work after adding researches the person the ad names", async () => {
  const { core } = createTestCore();
  const { jobAdId } = core.addJobAd(aJobAdDraft({ contactPersons: [klara] }));

  await core.completeContactWork(jobAdId);

  const [contact] = core.adContacts();
  expect(contact.linkedInUrl).toBe("https://www.linkedin.com/in/klara-edr-n");
  expect(contact.research.map((fact) => fact.fact)).toEqual(["Klara Edrén hires developers at E-hälsomyndigheten"]);
  expect(contact.isUnseen).toBe(false);
});

test("the contact work after adding searches for a contact when the ad names nobody", async () => {
  const { core, agent } = createTestCore();
  agent.findRecruiterForEveryJobAd();
  const { jobAdId } = core.addJobAd(aJobAdDraft({ title: "Fullstackutvecklare" }));

  await core.completeContactWork(jobAdId);

  expect(core.orphanAds()).toEqual([]);
  expect(core.adContacts().map((contact) => contact.name)).toEqual(["Recruiter for Fullstackutvecklare"]);
});

test("reading a link that was already added says so and points to where it is", async () => {
  const { core, agent } = createTestCore();
  agent.servePage(adUrl, { outcome: "job-ad", draft: aJobAdDraft() });
  const landing = core.addJobAd(aJobAdDraft({ adUrl, contactPersons: [klara] }));

  expect(await core.readJobAdPage(`${adUrl}#ansok`)).toEqual({ outcome: "already-added", landing });
});

test("an added ad for a job already found on Platsbanken merges with it, keeping the version that names a person", async () => {
  const { core, jobAdSource } = createTestCore();
  jobAdSource.publish(aFoundJobAd({ title: "Fullstackutvecklare", employerName: "E-hälsomyndigheten" }));
  await core.runDaily();

  const landing = core.addJobAd(aJobAdDraft({ title: "Fullstackutvecklare", adUrl, contactPersons: [klara] }));

  expect(core.orphanAds()).toEqual([]);
  const [contact] = core.adContacts();
  expect(contact.jobAds.map((jobAd) => jobAd.source)).toEqual(["manual"]);
  expect(landing).toEqual({ tab: "Ad Contacts", contactId: contact.id, jobAdId: contact.jobAds[0].id });
});

test("an added ad and its Contacts show even when the employer is a Blocked Company", async () => {
  const { core, jobAdSource } = createTestCore();
  core.blockCompany("E-hälsomyndigheten");
  jobAdSource.publish(aFoundJobAd({ title: "Testare", employerName: "E-hälsomyndigheten" }));
  await core.runDaily();

  core.addJobAd(aJobAdDraft({ title: "Fullstackutvecklare", contactPersons: [klara] }));
  core.addJobAd(aJobAdDraft({ title: "Backendutvecklare", adUrl: "https://upgraded.se/konsultuppdrag/backend" }));

  expect(core.adContacts().map((contact) => contact.name)).toEqual(["Klara Edrén"]);
  expect(core.adContacts()[0].jobAds.map((jobAd) => jobAd.title)).toEqual(["Fullstackutvecklare"]);
  expect(core.orphanAds().map((jobAd) => jobAd.title)).toEqual(["Backendutvecklare"]);
});

test("the employer of an added ad becomes a Target Company", () => {
  const { core } = createTestCore();

  core.addJobAd(aJobAdDraft({ employerName: "E-hälsomyndigheten", location: "Kalmar" }));

  expect(core.targetCompanies().map((company) => company.name)).toEqual(["E-hälsomyndigheten"]);
});

test.each([
  { field: "title", draft: aJobAdDraft({ title: "   " }) },
  { field: "employer", draft: aJobAdDraft({ employerName: " " }) },
])("an added ad without a $field is refused and nothing is saved", ({ draft }) => {
  const { core } = createTestCore();

  expect(() => core.addJobAd(draft)).toThrow(InvalidJobAdError);
  expect(core.orphanAds()).toEqual([]);
  expect(core.targetCompanies()).toEqual([]);
});

test("the title and employer of an added ad are saved without surrounding spaces", () => {
  const { core } = createTestCore();

  core.addJobAd(aJobAdDraft({ title: "  Fullstackutvecklare ", employerName: " E-hälsomyndigheten  " }));

  expect(core.orphanAds()[0]).toMatchObject({ title: "Fullstackutvecklare", employerName: "E-hälsomyndigheten" });
  expect(core.targetCompanies().map((company) => company.name)).toEqual(["E-hälsomyndigheten"]);
});

test("an added ad whose link is gone becomes a Closed Ad on the next Daily Run, and its Contact turns cold", async () => {
  const { core, manualSource, clock } = createTestCore();
  const draft = aJobAdDraft({ contactPersons: [klara] });
  core.addJobAd(draft);
  core.addJobAd(aJobAdDraft({ title: "Backendutvecklare", adUrl: "https://upgraded.se/konsultuppdrag/backend" }));

  clock.advanceDays(1);
  manualSource.withdraw(draft.adUrl);
  await core.runDaily();

  expect(core.adContacts()).toEqual([]);
  expect(core.coldContacts().map((contact) => contact.name)).toEqual(["Klara Edrén"]);
  expect(core.orphanAds().map((jobAd) => jobAd.title)).toEqual(["Backendutvecklare"]);
});

test("an added ad becomes a Closed Ad once its closing date has passed", async () => {
  const { core, clock } = createTestCore();
  core.addJobAd(aJobAdDraft({ closesAt: "2026-12-04T23:59:59" }));

  clock.advanceDays(4);
  await core.runDaily();

  expect(core.orphanAds()).toEqual([]);
});

function addAdsNamingAPerson(core: ReturnType<typeof createTestCore>["core"], count: number): void {
  for (let number = 1; number <= count; number++) {
    core.addJobAd(
      aJobAdDraft({
        employerName: `Myndighet ${number}`,
        adUrl: `https://upgraded.se/konsultuppdrag/${number}`,
        contactPersons: [{ ...klara, name: `Klara Edrén ${number}`, email: `klara${number}@upgraded.se` }],
      }),
    );
  }
}

test("Contacts from added ads do not count against the Daily Run's limit", async () => {
  const { core, agent, jobAdSource } = createTestCore();
  addAdsNamingAPerson(core, 31);
  agent.findRecruiterForEveryJobAd();
  jobAdSource.publish(aFoundJobAd({ title: "Frontendutvecklare" }));

  await core.runDaily();

  expect(core.adContacts()).toHaveLength(32);
  expect(core.adContacts().map((contact) => contact.name)).toContain("Recruiter for Frontendutvecklare");
});
