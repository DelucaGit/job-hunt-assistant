"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { sharedAppCore } from "@/composition/shared-app-core";
import { InvalidEmailAddressError } from "@/core";
import type { DailyRunStatus, StatusChange } from "@/core";
import { knownContactTabPath } from "./contact-tab/contact-tabs";
import type { ContactTabSlug } from "./contact-tab/contact-tabs";
import type { FailedResult } from "./shared/failed-result";

export type DailyRunState =
  | { status: "idle" }
  | { status: "searching" }
  | FinishedDailyRunState
  | FailedResult;

export type FinishedDailyRunState = {
  status: "finished";
  finishedAt: string;
  jobAdsFound: number;
  contactsAdded: number;
};

const dailyRunFailed = "Today's run failed.";

function toDailyRunState(status: DailyRunStatus): DailyRunState {
  switch (status.state) {
    case "not-run-today":
      return { status: "idle" };
    case "running":
      return { status: "searching" };
    case "failed":
      return { status: "failed", message: dailyRunFailed };
    case "finished":
      return {
        status: "finished",
        finishedAt: status.finishedAt,
        jobAdsFound: status.jobAdsFound,
        contactsAdded: status.contactsAdded,
      };
  }
}

export async function runDailyNow(): Promise<DailyRunState> {
  const core = sharedAppCore();
  try {
    await core.runDaily();
    revalidatePath("/", "layout");
    return toDailyRunState(core.dailyRunStatus());
  } catch (error) {
    console.error("Daily Run failed", error);
    return { status: "failed", message: dailyRunFailed };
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

async function markAcceptedAndDraft(contactId: number): Promise<void> {
  try {
    await sharedAppCore().markAccepted(contactId);
  } catch (error) {
    console.error("Marking Accepted or writing the LinkedIn Message draft failed", error);
  }
}

export async function changeContactStatus(
  tab: ContactTabSlug,
  contactId: number,
  change: StatusChange,
): Promise<void> {
  const tabPath = knownContactTabPath(tab);
  const core = sharedAppCore();
  const commands: Record<StatusChange, (id: number) => unknown> = {
    Contacted: core.markContacted,
    Accepted: markAcceptedAndDraft,
    Replied: core.markReplied,
    Dismissed: core.dismiss,
  };
  if (!Object.hasOwn(commands, change)) throw new Error(`Unknown status change: ${change}`);
  await commands[change](contactId);
  revalidatePath("/", "layout");
  redirect(tabPath);
}

export type SaveEmailResult = { status: "saved" } | FailedResult;

export async function saveContactEmail(contactId: number, email: string): Promise<SaveEmailResult> {
  try {
    sharedAppCore().saveEmail(contactId, email);
  } catch (error) {
    if (error instanceof InvalidEmailAddressError) return { status: "failed", message: error.message };
    console.error("Saving the email address failed", error);
    return { status: "failed", message: "Could not save the email address. Try again." };
  }
  revalidatePath("/", "layout");
  return { status: "saved" };
}

export async function eraseContact(tab: ContactTabSlug, contactId: number): Promise<void> {
  const tabPath = knownContactTabPath(tab);
  sharedAppCore().erase(contactId);
  revalidatePath("/", "layout");
  redirect(tabPath);
}

export async function markContactSeen(contactId: number): Promise<void> {
  sharedAppCore().markContactSeen(contactId);
  revalidatePath("/", "layout");
}
