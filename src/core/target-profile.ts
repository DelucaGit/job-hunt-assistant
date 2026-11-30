export type TargetLocation = {
  name: string;
  platsbankenMunicipalityId: string;
};

export type TargetProfile = {
  locations: TargetLocation[];
  includeRemote: boolean;
};
