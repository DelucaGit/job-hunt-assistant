"use server";

import { revalidatePath } from "next/cache";
import { sharedAppCore } from "@/composition/shared-app-core";
import type { StatusChange } from "@/core";

export type DailyRunState =
  | { status: "idle" }
  | { status: "finished"; message: string }
  | { status: "failed"; message: string };

export async function runDailyNow(): Promise<DailyRunState> {
  try {
    const result = await sharedAppCore().runDaily();
    revalidatePath("/", "layout");
    return { status: "finished", message: `Daily Run finished: ${result.jobAdsFound} Job Ads found.` };
  } catch (error) {
    console.error("Daily Run failed", error);
    return { status: "failed", message: "Daily Run failed. Try again later." };
  }
}

export async function changeContactStatus(contactId: number, change: StatusChange): Promise<void> {
  const core = sharedAppCore();
  const commands: Record<StatusChange, (id: number) => void> = {
    Contacted: core.markContacted,
    Replied: core.markReplied,
    Dismissed: core.dismiss,
  };
  if (!Object.hasOwn(commands, change)) throw new Error(`Unknown status change: ${change}`);
  commands[change](contactId);
  revalidatePath("/", "layout");
}

export async function eraseContact(contactId: number): Promise<void> {
  sharedAppCore().erase(contactId);
  revalidatePath("/", "layout");
}
