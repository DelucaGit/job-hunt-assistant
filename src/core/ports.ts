import type { AboutMe } from "./about-me";
import type { AdContact, IdentifiedContactPerson } from "./contact";
import type { DailyRunEnding, DailyRunRecord } from "./daily-run";
import type { FoundJobAd, OrphanAd } from "./job-ad";
import type { TargetProfile } from "./target-profile";

export interface JobAdSource {
  findJobAds(targetProfile: TargetProfile): Promise<FoundJobAd[]>;
}

export interface Clock {
  now(): Date;
}

export interface Storage {
  saveFoundJobAd(jobAd: FoundJobAd, seenAt: string): number;
  saveAdContact(person: IdentifiedContactPerson, jobAdId: number, foundAt: string): void;
  listOrphanAds(): OrphanAd[];
  listAdContacts(): AdContact[];
  loadTargetProfile(): TargetProfile | null;
  saveTargetProfile(targetProfile: TargetProfile): void;
  loadAboutMe(): AboutMe | null;
  saveAboutMe(aboutMe: AboutMe): void;
  findDailyRun(runDate: string): DailyRunRecord | null;
  claimDailyRun(runDate: string, startedAt: string): boolean;
  restartDailyRun(runDate: string, startedAt: string): void;
  endDailyRun(runDate: string, ending: DailyRunEnding): void;
}
