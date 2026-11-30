import type { ContactPerson } from "./contact";

export type JobAdSourceName = "platsbanken";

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
  description: string | null;
  contactPersons: ContactPerson[];
};

export type JobAd = Omit<FoundJobAd, "contactPersons"> & {
  id: number;
  firstSeenAt: string;
  lastSeenAt: string;
};

export type OrphanAd = JobAd;
