"use server";

import { revalidatePath } from "next/cache";
import { sharedAppCore } from "@/composition/shared-app-core";
import { employerTypes, seniorities } from "@/core";
import type { EmployerType, Seniority, TargetLocation, TargetProfile } from "@/core";
import type { FailedResult } from "../failed-result";
import { checkboxField, textField } from "../form-fields";
import { ownMessageSeparator, locationSeparator } from "./form-format";

export type SaveState = { status: "idle" } | { status: "saved"; message: string } | FailedResult;

class InvalidFormError extends Error {}

function nonEmptyLines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

function parseLocation(line: string): TargetLocation {
  const [name, platsbankenMunicipalityId, ...rest] = line.split(locationSeparator).map((part) => part.trim());
  if (!name || !platsbankenMunicipalityId || rest.length > 0) {
    throw new InvalidFormError(`Write each location as "Name ${locationSeparator} municipality ID": "${line}"`);
  }
  return { name, platsbankenMunicipalityId };
}

function oneOf<T extends string>(allowed: readonly T[], value: string, label: string): T {
  const match = allowed.find((option) => option === value);
  if (!match) {
    throw new InvalidFormError(`Choose a valid ${label}.`);
  }
  return match;
}

function parseTargetProfile(form: FormData): TargetProfile {
  return {
    roles: nonEmptyLines(textField(form, "roles")),
    seniority: {
      preferred: oneOf<Seniority>(seniorities, textField(form, "preferredSeniority"), "seniority"),
      acceptsOthers: checkboxField(form, "acceptsOtherSeniority"),
    },
    locations: nonEmptyLines(textField(form, "locations")).map(parseLocation),
    includeRemote: checkboxField(form, "includeRemote"),
    employerPreference: oneOf<EmployerType>(employerTypes, textField(form, "employerPreference"), "employer preference"),
  };
}

function parseOwnMessages(text: string): string[] {
  return text
    .split(new RegExp(`^\\s*${ownMessageSeparator}\\s*$`, "m"))
    .map((message) => message.trim())
    .filter((message) => message.length > 0);
}

function failureFor(error: unknown): SaveState {
  if (error instanceof InvalidFormError) {
    return { status: "failed", message: error.message };
  }
  console.error("Saving settings failed", error);
  return { status: "failed", message: "Saving failed. Try again later." };
}

export async function saveTargetProfile(_previous: SaveState, form: FormData): Promise<SaveState> {
  try {
    sharedAppCore().editTargetProfile(parseTargetProfile(form));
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
