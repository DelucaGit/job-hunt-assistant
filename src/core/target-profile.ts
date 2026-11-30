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
