import { companyKeyOf } from "./company";
import type { ContactPerson } from "./contact";

export type JobAdSourceName = "platsbanken" | "career-page" | "manual";

export type FoundJobAd = {
  source: JobAdSourceName;
  sourceId: string;
  title: string;
  employerName: string;
  employerOrganizationNumber: string | null;
  location: string | null;
  remote: boolean;
  requiresExperience: boolean | null;
  adUrl: string;
  applyUrl: string;
  publishedAt: string;
  closesAt: string | null;
  description: string | null;
  contactPersons: ContactPerson[];
};

export type JobAdDraft = Omit<FoundJobAd, "source" | "sourceId" | "employerOrganizationNumber" | "publishedAt"> & {
  publishedAt: string | null;
};

export class InvalidJobAdError extends Error {}

export type JobAdPageReading = { outcome: "job-ad"; draft: JobAdDraft } | { outcome: "unreachable" | "no-job-ad" };

export type JobAd = Omit<FoundJobAd, "contactPersons"> & {
  id: number;
  firstSeenAt: string;
  lastSeenAt: string;
};

export type StoredJobAd = JobAd & {
  namesContactPerson: boolean;
  mergedInto: number | null;
  closedAt: string | null;
};

export type OrphanAd = JobAd & { isUnseen: boolean };

const minimumTitleSimilarity = 0.6;

const fillerWords = new Set(["och", "and", "to", "till", "for", "för", "i", "in", "at", "på", "vi", "söker", "sökes"]);

const seniorityWords = new Set(["junior", "senior", "lead", "principal", "trainee"]);

function wordsOf(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^\p{L}\p{N}#+]+/u)
    .filter((word) => word !== "");
}

function titleWordsOf(jobAd: JobAd, placeWords: Set<string>): Set<string> {
  return new Set(wordsOf(jobAd.title).filter((word) => !fillerWords.has(word) && !placeWords.has(word)));
}

function placeWordsOf(...jobAds: JobAd[]): Set<string> {
  return new Set(jobAds.flatMap((jobAd) => wordsOf(jobAd.location ?? "")));
}

function senioritiesOf(words: Set<string>): string {
  return [...words].filter((word) => seniorityWords.has(word)).sort().join(" ");
}

function overlapOf(first: Set<string>, second: Set<string>): number {
  const shared = [...first].filter((word) => second.has(word)).length;
  const all = new Set([...first, ...second]).size;
  return all === 0 ? 0 : shared / all;
}

function hasSimilarTitle(first: JobAd, second: JobAd): boolean {
  const placeWords = placeWordsOf(first, second);
  const firstWords = titleWordsOf(first, placeWords);
  const secondWords = titleWordsOf(second, placeWords);
  if (senioritiesOf(firstWords) !== senioritiesOf(secondWords)) return false;
  return overlapOf(firstWords, secondWords) >= minimumTitleSimilarity;
}

export function isDuplicateJobAd(first: JobAd, second: JobAd): boolean {
  return (
    first.source !== second.source &&
    companyKeyOf(first.employerName) === companyKeyOf(second.employerName) &&
    hasSimilarTitle(first, second)
  );
}

export function keptAndMergedVersions(existing: StoredJobAd, found: StoredJobAd): [StoredJobAd, StoredJobAd] {
  return found.namesContactPerson && !existing.namesContactPerson ? [found, existing] : [existing, found];
}

export function contactSearchUrlOf(jobAd: Pick<JobAd, "title" | "employerName">): string {
  const query = `"${jobAd.employerName}" ${jobAd.title} recruiter OR "hiring manager" OR rekryterare`;
  return `https://www.google.com/search?q=${encodeURIComponent(query)}`;
}

export function hasPassedClosingDate(jobAd: JobAd, now: Date): boolean {
  return jobAd.closesAt !== null && new Date(jobAd.closesAt).getTime() < now.getTime();
}
