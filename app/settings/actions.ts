"use server";

import { revalidatePath } from "next/cache";
import { sharedAppCore } from "@/composition/shared-app-core";
import { InvalidTargetProfileError } from "@/core";
import type { FailedResult } from "../shared/failed-result";
import { checkboxField, textField } from "../shared/form-fields";
import { ownMessageSeparator } from "./form-format";

export type SaveState = { status: "idle" } | { status: "saved"; message: string } | FailedResult;

function parseOwnMessages(text: string): string[] {
  return text
    .split(new RegExp(`^\\s*${ownMessageSeparator}\\s*$`, "m"))
    .map((message) => message.trim())
    .filter((message) => message.length > 0);
}

function failureFor(error: unknown): SaveState {
  if (error instanceof InvalidTargetProfileError) {
    return { status: "failed", message: error.message };
  }
  console.error("Saving settings failed", error);
  return { status: "failed", message: "Saving failed. Try again later." };
}

export async function saveTargetProfile(_previous: SaveState, form: FormData): Promise<SaveState> {
  try {
    sharedAppCore().editTargetProfile({
      roles: textField(form, "roles"),
      preferredSeniority: textField(form, "preferredSeniority"),
      acceptsOtherSeniority: checkboxField(form, "acceptsOtherSeniority"),
      locations: textField(form, "locations"),
      includeRemote: checkboxField(form, "includeRemote"),
      employerPreference: textField(form, "employerPreference"),
    });
    revalidatePath("/settings/target-profile");
    return { status: "saved", message: "Target Profile saved. The next Daily Run uses it." };
  } catch (error) {
    return failureFor(error);
  }
}

export async function saveAboutMe(_previous: SaveState, form: FormData): Promise<SaveState> {
  try {
    sharedAppCore().editAboutMe({
      text: textField(form, "text"),
      ownMessages: parseOwnMessages(textField(form, "ownMessages")),
    });
    revalidatePath("/settings/about-me");
    return { status: "saved", message: "About Me saved. The next Message Draft uses it." };
  } catch (error) {
    return failureFor(error);
  }
}
