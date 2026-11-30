import type { AboutMe } from "./about-me";
import { identifyContactPerson } from "./contact";
import type { AdContact } from "./contact";
import type { FoundJobAd, OrphanAd } from "./job-ad";
import type { Clock, JobAdSource, Storage } from "./ports";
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

  function saveJobAdWithItsContacts(jobAd: FoundJobAd, seenAt: string): void {
    const jobAdId = storage.saveFoundJobAd(jobAd, seenAt);
    jobAd.contactPersons
      .map((person) => identifyContactPerson(person, jobAd.employerName))
      .filter((person) => person !== null)
      .forEach((person) => storage.saveAdContact(person, jobAdId, seenAt));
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
      return storage.listAdContacts();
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
