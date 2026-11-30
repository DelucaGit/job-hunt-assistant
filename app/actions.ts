"use server";

import { revalidatePath } from "next/cache";
import { sharedAppCore } from "@/composition/shared-app-core";
import type { DailyRunStatus } from "@/core";

export type DailyRunState =
  | { status: "idle" }
  | { status: "searching" }
  | { status: "finished"; message: string }
  | { status: "failed"; message: string };

const tryAgainLater = "Daily Run failed. Try again later.";

function toDailyRunState(status: DailyRunStatus): DailyRunState {
  switch (status.state) {
    case "not-run-today":
      return { status: "idle" };
    case "running":
      return { status: "searching" };
    case "failed":
      return { status: "failed", message: tryAgainLater };
    case "finished":
      return { status: "finished", message: `Daily Run finished: ${status.jobAdsFound} Job Ads found.` };
  }
}

export async function runDailyNow(): Promise<DailyRunState> {
  try {
    const result = await sharedAppCore().runDaily();
    revalidatePath("/", "layout");
    return { status: "finished", message: `Daily Run finished: ${result.jobAdsFound} Job Ads found.` };
  } catch (error) {
    console.error("Daily Run failed", error);
    return { status: "failed", message: tryAgainLater };
  }
}

export async function startDailyRunIfDue(): Promise<DailyRunState> {
  const core = sharedAppCore();
  core.runDailyIfDue().catch((error: unknown) => console.error("Catch-up Daily Run failed", error));
  return toDailyRunState(core.dailyRunStatus());
}

export async function currentDailyRunState(): Promise<DailyRunState> {
  return toDailyRunState(sharedAppCore().dailyRunStatus());
}
