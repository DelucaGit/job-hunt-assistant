"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { sharedAppCore } from "@/composition/shared-app-core";
import { InvalidJobAdError } from "@/core";
import type { AddedJobAdLanding, AddingReading, JobAdDraft } from "@/core";
import type { FailedResult } from "../shared/failed-result";
import { checkboxField, textField } from "../shared/form-fields";
import { contactWorkInProgress, markContactWorkFinished, markContactWorkStarted } from "./contact-work";
import { landingPath } from "./landing";

export type ReadPageState = { status: "idle" } | { status: "read"; url: string; reading: AddingReading } | FailedResult;

export type RequiredJobAdField = "title" | "employerName";

export type SaveJobAdState =
  | { status: "idle" }
  | { status: "invalid"; field: RequiredJobAdField; message: string }
  | FailedResult;

const readingFailed = "Reading the page failed. Try again later.";
const savingFailed = "Saving the Job Ad failed. Try again later.";

function isWebLink(text: string): boolean {
  try {
    const { protocol } = new URL(text);
    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
}

export async function readJobAdPageAt(_previous: ReadPageState, form: FormData): Promise<ReadPageState> {
  const url = textField(form, "url");
  if (!isWebLink(url)) return { status: "failed", message: "Enter a full link that starts with https://." };
  try {
    return { status: "read", url, reading: await sharedAppCore().readJobAdPage(url) };
  } catch (error) {
    console.error("Reading the job ad page failed", error);
    return { status: "failed", message: readingFailed };
  }
}

function optionalText(form: FormData, name: string): string | null {
  const value = textField(form, name);
  return value === "" ? null : value;
}

function endOfDayOrNull(date: string | null): string | null {
  return date === null ? null : `${date}T23:59:59`;
}

function textsOf(form: FormData, name: string): string[] {
  return form.getAll(name).map((value) => (typeof value === "string" ? value.trim() : ""));
}

function nullWhenBlank(text: string | undefined): string | null {
  return text === undefined || text === "" ? null : text;
}

function contactPersonsOf(form: FormData): JobAdDraft["contactPersons"] {
  const titles = textsOf(form, "contactTitle");
  const emails = textsOf(form, "contactEmail");
  const phones = textsOf(form, "contactPhone");
  return textsOf(form, "contactName").flatMap((name, index) => {
    if (name === "") return [];
    return [
      {
        name,
        title: nullWhenBlank(titles[index]),
        email: nullWhenBlank(emails[index]),
        phone: nullWhenBlank(phones[index]),
      },
    ];
  });
}

function draftOf(form: FormData): JobAdDraft {
  const adUrl = textField(form, "adUrl");
  return {
    title: textField(form, "title"),
    employerName: textField(form, "employerName"),
    location: optionalText(form, "location"),
    remote: checkboxField(form, "remote"),
    requiresExperience: checkboxField(form, "requiresExperience"),
    adUrl,
    applyUrl: optionalText(form, "applyUrl") ?? adUrl,
    publishedAt: optionalText(form, "publishedAt"),
    closesAt: endOfDayOrNull(optionalText(form, "closesAt")),
    description: optionalText(form, "description"),
    contactPersons: contactPersonsOf(form),
  };
}

function missingFieldOf(draft: JobAdDraft): RequiredJobAdField {
  return draft.title === "" ? "title" : "employerName";
}

function completeContactWorkLater(jobAdId: number): void {
  markContactWorkStarted(jobAdId);
  after(async () => {
    try {
      await sharedAppCore().completeContactWork(jobAdId);
    } catch (error) {
      console.error("Contact work for an added Job Ad failed", error);
    } finally {
      markContactWorkFinished(jobAdId);
    }
    try {
      revalidatePath("/", "layout");
    } catch (error) {
      console.error("Revalidating after contact work failed", error);
    }
  });
}

export async function saveAddedJobAd(_previous: SaveJobAdState, form: FormData): Promise<SaveJobAdState> {
  const draft = draftOf(form);
  let landing: AddedJobAdLanding;
  try {
    landing = sharedAppCore().addJobAd(draft);
  } catch (error) {
    if (error instanceof InvalidJobAdError) {
      return { status: "invalid", field: missingFieldOf(draft), message: error.message };
    }
    console.error("Saving the added Job Ad failed", error);
    return { status: "failed", message: savingFailed };
  }
  completeContactWorkLater(landing.jobAdId);
  revalidatePath("/", "layout");
  redirect(landingPath(landing));
}

export async function contactWorkStillRunning(): Promise<number> {
  return contactWorkInProgress();
}
