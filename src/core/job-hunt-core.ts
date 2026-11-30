import type { AboutMe } from "./about-me";
import { identifyContactPerson } from "./contact";
import type { AdContact, HistoryContact, IdentifiedContactPerson } from "./contact";
import { assertStatusChangeAllowed, belongsInTabs } from "./contact-status";
import type { FoundJobAd, OrphanAd } from "./job-ad";
import type { Clock, JobAdSource, Storage } from "./ports";
import { suppressionMarkersOf } from "./suppression";
import type { TargetProfile } from "./target-profile";

export type ProfileSeed = {
  targetProfile: TargetProfile;
  aboutMe: AboutMe;
};

export type JobHuntCoreDependencies = {
  jobAdSources: JobAdSource[];
  clock: Clock;
  storage: Storage;
  seed: ProfileSeed;
};

export type DailyRunResult = {
  jobAdsFound: number;
};

export type JobHuntCore = {
  runDaily(): Promise<DailyRunResult>;
  orphanAds(): OrphanAd[];
  adContacts(): AdContact[];
  contactHistory(): HistoryContact[];
  markContacted(contactId: number): void;
  markReplied(contactId: number): void;
  dismiss(contactId: number): void;
  erase(contactId: number): void;
  targetProfile(): TargetProfile;
  editTargetProfile(targetProfile: TargetProfile): void;
  aboutMe(): AboutMe;
  editAboutMe(aboutMe: AboutMe): void;
};

function seedProfileOnFirstRun(storage: Storage, seed: ProfileSeed): void {
  if (storage.loadTargetProfile() === null) {
    storage.saveTargetProfile(seed.targetProfile);
  }
  if (storage.loadAboutMe() === null) {
    storage.saveAboutMe(seed.aboutMe);
  }
}

export function createJobHuntCore(dependencies: JobHuntCoreDependencies): JobHuntCore {
  const { jobAdSources, clock, storage, seed } = dependencies;
  seedProfileOnFirstRun(storage, seed);

  function currentTargetProfile(): TargetProfile {
    return storage.loadTargetProfile() ?? seed.targetProfile;
  }

  function currentAboutMe(): AboutMe {
    return storage.loadAboutMe() ?? seed.aboutMe;
  }

  async function findJobAdsInAllSources(): Promise<FoundJobAd[]> {
    const targetProfile = currentTargetProfile();
    const found: FoundJobAd[] = [];
    for (const source of jobAdSources) {
      found.push(...(await source.findJobAds(targetProfile)));
    }
    return found;
  }

  function isSuppressedAt(person: IdentifiedContactPerson, employerName: string): boolean {
    return storage.isSuppressed(suppressionMarkersOf(person, [employerName]));
  }

  function saveJobAdWithItsContacts(jobAd: FoundJobAd, seenAt: string): void {
    const jobAdId = storage.saveFoundJobAd(jobAd, seenAt);
    jobAd.contactPersons
      .map((person) => identifyContactPerson(person, jobAd.employerName))
      .filter((person) => person !== null)
      .filter((person) => !isSuppressedAt(person, jobAd.employerName))
      .forEach((person) => storage.saveAdContact(person, jobAdId, seenAt));
  }

  function existingContact(contactId: number): HistoryContact {
    const contact = storage.findContact(contactId);
    if (contact === null) throw new Error(`Contact ${contactId} does not exist.`);
    return contact;
  }

  function changeStatus(contactId: number, status: "Contacted" | "Replied"): void {
    assertStatusChangeAllowed(existingContact(contactId).status, status);
    storage.setContactStatus(contactId, status);
  }

  function removeAndSuppress(contact: HistoryContact): void {
    const employerNames = contact.jobAds.map((jobAd) => jobAd.employerName);
    storage.deleteContactAndSuppress(contact.id, suppressionMarkersOf(contact, employerNames));
  }

  return {
    async runDaily() {
      const foundJobAds = await findJobAdsInAllSources();
      const seenAt = clock.now().toISOString();
      foundJobAds.forEach((jobAd) => saveJobAdWithItsContacts(jobAd, seenAt));
      return { jobAdsFound: foundJobAds.length };
    },

    orphanAds() {
      return storage.listOrphanAds();
    },

    adContacts() {
      return storage.listAdContacts().filter((contact) => belongsInTabs(contact.status));
    },

    contactHistory() {
      return storage.listAllContacts().filter((contact) => !belongsInTabs(contact.status));
    },

    markContacted(contactId) {
      changeStatus(contactId, "Contacted");
    },

    markReplied(contactId) {
      changeStatus(contactId, "Replied");
    },

    dismiss(contactId) {
      const contact = existingContact(contactId);
      assertStatusChangeAllowed(contact.status, "Dismissed");
      removeAndSuppress(contact);
    },

    erase(contactId) {
      removeAndSuppress(existingContact(contactId));
    },

    targetProfile: currentTargetProfile,

    editTargetProfile(targetProfile) {
      storage.saveTargetProfile(targetProfile);
    },

    aboutMe: currentAboutMe,

    editAboutMe(aboutMe) {
      storage.saveAboutMe(aboutMe);
    },
  };
}
