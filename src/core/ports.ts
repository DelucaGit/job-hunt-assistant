import type {
  AdContact,
  ContactPerson,
  ContactProfile,
  ContactStatus,
  FoundContact,
  IdentifiedFoundContact,
} from "./contact";
import type { FoundJobAd, JobAd, OrphanAd } from "./job-ad";
import type { TargetProfile } from "./target-profile";

export interface JobAdSource {
  findJobAds(targetProfile: TargetProfile): Promise<FoundJobAd[]>;
}

export interface Agent {
  findContact(jobAd: JobAd): Promise<FoundContact | null>;
  researchContact(person: ContactPerson, jobAd: JobAd): Promise<ContactProfile>;
}

export interface Clock {
  now(): Date;
}

export interface Storage {
  saveFoundJobAd(jobAd: FoundJobAd, seenAt: string): JobAd;
  linkKnownContact(identityKey: string, jobAdId: number): boolean;
  saveNewAdContact(contact: IdentifiedFoundContact, jobAdId: number, foundAt: string): void;
  markContactSearched(jobAdId: number, searchedAt: string): void;
  countContactsWithStatus(status: ContactStatus): number;
  listOrphanAds(): OrphanAd[];
  listOrphanAdsAwaitingContactSearch(): OrphanAd[];
  listAdContacts(): AdContact[];
}
