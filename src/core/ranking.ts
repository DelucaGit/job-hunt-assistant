import type { AdContact } from "./contact";
import type { JobAd } from "./job-ad";
import type { Seniority, TargetProfile } from "./target-profile";

type Rank = number[];

export type Ranking = {
  compareJobAds(first: JobAd, second: JobAd): number;
  compareAdContacts(first: AdContact, second: AdContact): number;
};

const juniorTitlePattern = /junior|trainee|graduate|nyexaminerad|entry[- ]level/i;
const seniorTitlePattern = /senior|lead|principal|architect|arkitekt|expert/i;

function seniorityOf(jobAd: JobAd): Seniority {
  if (juniorTitlePattern.test(jobAd.title) || jobAd.requiresExperience === false) return "junior";
  return seniorTitlePattern.test(jobAd.title) ? "senior" : "mid";
}

function employerTypeOf(jobAd: JobAd): "private" | "public" {
  return jobAd.employerOrganizationNumber?.startsWith("2") ? "public" : "private";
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

  function seniorityTier(jobAd: JobAd): number {
    return seniorityOf(jobAd) === targetProfile.seniority.preferred ? 0 : 1;
  }

  function employerTier(jobAd: JobAd): number {
    const preference = targetProfile.employerPreference;
    return preference === "any" || employerTypeOf(jobAd) === preference ? 0 : 1;
  }

  function rankOf(jobAd: JobAd): Rank {
    return [locationTier(jobAd), seniorityTier(jobAd), employerTier(jobAd)];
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
