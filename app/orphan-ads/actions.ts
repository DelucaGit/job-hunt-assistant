"use server";

import { revalidatePath } from "next/cache";
import { sharedAppCore } from "@/composition/shared-app-core";
import type { AdSummary } from "@/core";

export async function markOrphanAdSeen(jobAdId: number): Promise<void> {
  sharedAppCore().markOrphanAdSeen(jobAdId);
  revalidatePath("/", "layout");
}

export type SummarizeAdResult = { status: "ready"; summary: AdSummary } | { status: "failed" };

export async function summarizeAd(jobAdId: number): Promise<SummarizeAdResult> {
  try {
    return { status: "ready", summary: await sharedAppCore().summarizeAd(jobAdId) };
  } catch (error) {
    console.error("Ad Summary failed", error);
    return { status: "failed" };
  }
}
