import { tabPath } from "../tabs";

export const orphanAdsPath = tabPath("Orphan Ads");

export function orphanAdPath(jobAdId: number): string {
  return `${orphanAdsPath}/${jobAdId}`;
}

export const orphanAdsEmptyMessage = "No Orphan Ads yet. Press “Run now” to start a Daily Run.";
