import type { AddedJobAdLanding } from "@/core";
import { contactDetailPath } from "../contact-tab/contact-tabs";
import { tabPath, tabs } from "../tabs";

export const addedJobAdParam = "jobAd";

export function landingPath(landing: AddedJobAdLanding): string {
  if (landing.tab === "Ad Contacts") return contactDetailPath(tabs["Ad Contacts"].slug, landing.contactId);
  return `${tabPath("Orphan Ads")}?${addedJobAdParam}=${landing.jobAdId}`;
}

export function landingLabel(landing: AddedJobAdLanding): string {
  return landing.tab === "Ad Contacts" ? "Open its Contact in Ad Contacts" : "Open it in Orphan Ads";
}
