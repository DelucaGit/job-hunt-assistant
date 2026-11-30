"use server";

import { revalidatePath } from "next/cache";
import { sharedAppCore } from "@/composition/shared-app-core";

export type DailyRunState =
  | { status: "idle" }
  | { status: "finished"; message: string }
  | { status: "failed"; message: string };

export async function runDailyNow(): Promise<DailyRunState> {
  try {
    const result = await sharedAppCore().runDaily();
    revalidatePath("/", "layout");
    return { status: "finished", message: `Daily Run finished: ${result.jobAdsFound} Job Ads found, ${result.contactsAdded} new Contacts.` };
  } catch (error) {
    console.error("Daily Run failed", error);
    return { status: "failed", message: "Daily Run failed. Try again later." };
  }
}
