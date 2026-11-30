export type JobAdSourceName = "platsbanken";

export type FoundJobAd = {
  source: JobAdSourceName;
  sourceId: string;
  title: string;
  employerName: string;
  location: string | null;
  adUrl: string;
  applyUrl: string;
  publishedAt: string;
};

export type JobAd = FoundJobAd & {
  id: number;
  firstSeenAt: string;
  lastSeenAt: string;
};

export type OrphanAd = JobAd;
