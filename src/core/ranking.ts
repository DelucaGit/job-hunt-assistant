import type { AdContact } from "./contact";
import type { JobAd } from "./job-ad";
import type { TargetProfile } from "./target-profile";

type Rank = number[];

export type Ranking = {
  compareJobAds(first: JobAd, second: JobAd): number;
  compareAdContacts(first: AdContact, second: AdContact): number;
};

const juniorTitlePattern = /junior|trainee|graduate|nyexaminerad|entry[- ]level/i;

function isPublicEmployer(jobAd: JobAd): boolean {
  return jobAd.employerOrganizationNumber?.startsWith("2") ?? false;
}

function isJuniorRole(jobAd: JobAd): boolean {
  return juniorTitlePattern.test(jobAd.title) || jobAd.requiresExperience === false;
}

function compareRanks(first: Rank, second: Rank): number {
  const firstDifference = first.findIndex((value, index) => value !== second[index]);
  return firstDifference === -1 ? 0 : first[firstDifference] - second[firstDifference];
}

export function createRanking(targetProfile: TargetProfile): Ranking {
  const targetLocationNames = new Set(targetProfile.locations.map((location) => location.name.toLowerCase()));

  function locationTier(jobAd: JobAd): number {
    if (jobAd.location && targetLocationNames.has(jobAd.location.toLowerCase())) return 0;
    return jobAd.remote ? 1 : 2;
  }

  function rankOf(jobAd: JobAd): Rank {
    return [locationTier(jobAd), isJuniorRole(jobAd) ? 0 : 1, isPublicEmployer(jobAd) ? 1 : 0];
  }

  function compareJobAds(first: JobAd, second: JobAd): number {
    return compareRanks(rankOf(first), rankOf(second)) || second.publishedAt.localeCompare(first.publishedAt);
  }

  function bestJobAdOf(contact: AdContact): JobAd {
    return [...contact.jobAds].sort(compareJobAds)[0];
  }

  return {
    compareJobAds,
    compareAdContacts(first, second) {
      return compareJobAds(bestJobAdOf(first), bestJobAdOf(second));
    },
  };
}
