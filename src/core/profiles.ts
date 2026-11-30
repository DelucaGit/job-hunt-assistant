import type { AboutMe } from "./about-me";
import type { Storage } from "./ports";
import { createRanking } from "./ranking";
import type { Ranking } from "./ranking";
import { parseTargetProfile } from "./target-profile";
import type { TargetProfile, TargetProfileInput } from "./target-profile";

export type ProfileSeed = {
  targetProfile: TargetProfile;
  aboutMe: AboutMe;
};

export type Profiles = {
  targetProfile(): TargetProfile;
  aboutMe(): AboutMe;
  ranking(): Ranking;
  editTargetProfile(input: TargetProfileInput): void;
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

export function createProfiles(storage: Storage, seed: ProfileSeed): Profiles {
  seedProfileOnFirstRun(storage, seed);

  function targetProfile(): TargetProfile {
    return storage.loadTargetProfile() ?? seed.targetProfile;
  }

  return {
    targetProfile,

    aboutMe() {
      return storage.loadAboutMe() ?? seed.aboutMe;
    },

    ranking() {
      return createRanking(targetProfile());
    },

    editTargetProfile(input) {
      storage.saveTargetProfile(parseTargetProfile(input));
    },

    editAboutMe(aboutMe) {
      storage.saveAboutMe(aboutMe);
    },
  };
}
