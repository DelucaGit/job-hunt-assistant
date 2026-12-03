import { identifyContactPerson } from "./contact";
import type { AdContact } from "./contact";
import type { CompanyDirectory } from "./company-directory";
import { createContactFinding } from "./contact-finding";
import { createJobAdSaving } from "./job-ad-saving";
import { InvalidJobAdError } from "./job-ad";
import type { FoundJobAd, JobAd, JobAdDraft, JobAdPageReading } from "./job-ad";
import type { Agent, Clock, Storage } from "./ports";

export type AddedJobAdLanding =
  | { tab: "Orphan Ads"; jobAdId: number }
  | { tab: "Ad Contacts"; contactId: number; jobAdId: number };

export type AddingReading = JobAdPageReading | { outcome: "already-added"; landing: AddedJobAdLanding };

export type JobAdAdding = {
  readJobAdPage(url: string): Promise<AddingReading>;
  addJobAd(draft: JobAdDraft): AddedJobAdLanding;
  completeContactWork(jobAdId: number): Promise<void>;
};

export type JobAdAddingDependencies = {
  agent: Agent;
  companies: CompanyDirectory;
  clock: Clock;
  storage: Storage;
};

export function addedJobAdSourceIdOf(url: string): string {
  const parsed = new URL(url.trim());
  parsed.hash = "";
  return parsed.href.replace(/\/+$/, "");
}

function requiredFieldsOf(draft: JobAdDraft): JobAdDraft {
  const title = draft.title.trim();
  const employerName = draft.employerName.trim();
  if (title === "") throw new InvalidJobAdError("An added Job Ad needs a title.");
  if (employerName === "") throw new InvalidJobAdError("An added Job Ad needs an employer.");
  return { ...draft, title, employerName };
}

function foundJobAdOf(draft: JobAdDraft, addedAt: string): FoundJobAd {
  return {
    ...draft,
    source: "manual",
    sourceId: addedJobAdSourceIdOf(draft.adUrl),
    employerOrganizationNumber: null,
    publishedAt: draft.publishedAt ?? addedAt,
  };
}

export function createJobAdAdding(dependencies: JobAdAddingDependencies): JobAdAdding {
  const { agent, companies, clock, storage } = dependencies;
  const { isSuppressedAt, searchForContact } = createContactFinding(agent, storage);
  const saveJobAd = createJobAdSaving(storage);

  function saveNamedPersons(draft: JobAdDraft, jobAd: JobAd, addedAt: string): void {
    for (const contactPerson of draft.contactPersons) {
      const person = identifyContactPerson(contactPerson, jobAd.employerName);
      if (person === null || isSuppressedAt(person, jobAd.employerName)) continue;
      if (storage.linkKnownContact(person.identityKey, jobAd.id)) continue;
      storage.saveNewAdContact({ ...person, linkedInUrl: null, research: [] }, jobAd.employerName, jobAd.id, addedAt);
    }
  }

  function contactsOf(jobAd: JobAd): AdContact[] {
    return storage.listAdContacts().filter((contact) => contact.jobAds.some((linked) => linked.id === jobAd.id));
  }

  function contactIdsOf(jobAd: JobAd): number[] {
    return contactsOf(jobAd).map((contact) => contact.id);
  }

  function isUnresearched(contact: AdContact): boolean {
    return contact.linkedInUrl === null && contact.research.length === 0;
  }

  function landingOn(jobAd: JobAd): AddedJobAdLanding {
    const [firstContactId] = contactIdsOf(jobAd);
    return firstContactId === undefined
      ? { tab: "Orphan Ads", jobAdId: jobAd.id }
      : { tab: "Ad Contacts", contactId: firstContactId, jobAdId: jobAd.id };
  }

  function markSeen(jobAd: JobAd, seenAt: string): void {
    contactIdsOf(jobAd).forEach((contactId) => storage.markContactSeen(contactId, seenAt));
    storage.markJobAdsSeen([jobAd.id], seenAt);
  }

  function alreadyAdded(url: string): JobAd | undefined {
    const sourceId = addedJobAdSourceIdOf(url);
    return storage.listOpenJobAds().find((jobAd) => jobAd.source === "manual" && jobAd.sourceId === sourceId);
  }

  return {
    readJobAdPage(url) {
      const existing = alreadyAdded(url);
      if (existing !== undefined) return Promise.resolve({ outcome: "already-added", landing: landingOn(existing) });
      return agent.readJobAdPage(url);
    },

    addJobAd(untrimmedDraft) {
      const draft = requiredFieldsOf(untrimmedDraft);
      const addedAt = clock.now().toISOString();
      companies.addFoundCompany({ name: draft.employerName, location: draft.location, remote: draft.remote }, "job-ad");
      const saved = saveJobAd(foundJobAdOf(draft, addedAt), addedAt);
      if (saved === null) throw new Error("The added Job Ad is already closed.");
      saveNamedPersons(draft, saved, addedAt);
      markSeen(saved, addedAt);
      return landingOn(saved);
    },

    async completeContactWork(jobAdId) {
      const jobAd = storage.findJobAd(jobAdId);
      if (jobAd === null) throw new Error(`Job Ad ${jobAdId} does not exist.`);
      const contacts = contactsOf(jobAd);
      if (contacts.length === 0) {
        await searchForContact(jobAd, clock.now().toISOString());
        return;
      }
      for (const contact of contacts.filter(isUnresearched)) {
        storage.saveContactProfile(contact.id, await agent.researchContact(contact, jobAd));
      }
    },
  };
}
