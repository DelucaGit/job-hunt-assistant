import { tabPath } from "../tabs";

export const orphanAdsPath = tabPath("Orphan Ads");

export function orphanAdPath(jobAdId: number): string {
  return `${orphanAdsPath}/${jobAdId}`;
}
