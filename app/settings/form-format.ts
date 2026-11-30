import type { TargetLocation } from "@/core";

export const locationSeparator = "|";

export const ownMessageSeparator = "---";

export function locationsAsText(locations: TargetLocation[]): string {
  return locations
    .map((location) => `${location.name} ${locationSeparator} ${location.platsbankenMunicipalityId}`)
    .join("\n");
}

export function ownMessagesAsText(messages: string[]): string {
  return messages.join(`\n${ownMessageSeparator}\n`);
}
