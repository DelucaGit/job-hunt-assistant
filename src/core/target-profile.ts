export type TargetLocation = {
  name: string;
  platsbankenMunicipalityId: string;
};

export const seniorities = ["junior", "mid", "senior"] as const;

export type Seniority = (typeof seniorities)[number];

export const employerTypes = ["private", "public", "any"] as const;

export type EmployerType = (typeof employerTypes)[number];

export type TargetProfile = {
  roles: string[];
  seniority: {
    preferred: Seniority;
    acceptsOthers: boolean;
  };
  locations: TargetLocation[];
  includeRemote: boolean;
  employerPreference: EmployerType;
};

export const locationSeparator = "|";

export type TargetProfileInput = {
  roles: string;
  preferredSeniority: string;
  acceptsOtherSeniority: boolean;
  locations: string;
  includeRemote: boolean;
  employerPreference: string;
};

export class InvalidTargetProfileError extends Error {}

function nonEmptyLines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

function parseLocation(line: string): TargetLocation {
  const [name, platsbankenMunicipalityId, ...rest] = line.split(locationSeparator).map((part) => part.trim());
  if (!name || !platsbankenMunicipalityId || rest.length > 0) {
    throw new InvalidTargetProfileError(`Write each location as "Name ${locationSeparator} municipality ID": "${line}"`);
  }
  return { name, platsbankenMunicipalityId };
}

function oneOf<T extends string>(allowed: readonly T[], value: string, label: string): T {
  const match = allowed.find((option) => option === value.trim());
  if (!match) throw new InvalidTargetProfileError(`Choose a valid ${label}.`);
  return match;
}

export function parseTargetProfile(input: TargetProfileInput): TargetProfile {
  return {
    roles: nonEmptyLines(input.roles),
    seniority: {
      preferred: oneOf(seniorities, input.preferredSeniority, "seniority"),
      acceptsOthers: input.acceptsOtherSeniority,
    },
    locations: nonEmptyLines(input.locations).map(parseLocation),
    includeRemote: input.includeRemote,
    employerPreference: oneOf(employerTypes, input.employerPreference, "employer preference"),
  };
}

export function locationsAsText(locations: TargetLocation[]): string {
  return locations
    .map((location) => `${location.name} ${locationSeparator} ${location.platsbankenMunicipalityId}`)
    .join("\n");
}
