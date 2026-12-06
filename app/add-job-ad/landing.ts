import type { AddedJobAdLanding } from "@/core";
import { contactDetailPath } from "../contact-tab/contact-tabs";
import { orphanAdPath } from "../orphan-ads/orphan-ad-paths";
import { tabs } from "../tabs";

export function landingPath(landing: AddedJobAdLanding): string {
  if (landing.tab === "Ad Contacts") return contactDetailPath(tabs["Ad Contacts"].slug, landing.contactId);
  return orphanAdPath(landing.jobAdId);
}

export function landingLabel(landing: AddedJobAdLanding): string {
  return landing.tab === "Ad Contacts" ? "Open its Contact in Ad Contacts" : "Open it in Orphan Ads";
}
