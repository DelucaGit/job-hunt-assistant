export type FoundCompany = {
  name: string;
  location: string | null;
  remote: boolean;
};

export type CompanyOrigin = "seed" | "job-ad" | "user";

export type CompanyStanding = "target" | "removed" | "blocked";

export type Company = FoundCompany & {
  id: number;
  origin: CompanyOrigin;
  standing: CompanyStanding;
  coldContactsSearchedAt: string | null;
  careerPageReadAt: string | null;
};

export type TargetCompany = Company & { standing: "target" };

export type BlockedCompany = Company & { standing: "blocked" };

const legalFormSuffix = /(\s+(ab|aktiebolag|\(publ\)))+$/;

export function companyKeyOf(name: string): string {
  return name.replace(/\s+/g, " ").trim().toLowerCase().replace(legalFormSuffix, "").trim();
}

export function cleanFoundCompany(company: FoundCompany): FoundCompany | null {
  const name = company.name.replace(/\s+/g, " ").trim();
  if (name === "") return null;
  const location = company.location?.trim() || null;
  return { name, location, remote: company.remote };
}

export function isTargetCompany(company: Company): company is TargetCompany {
  return company.standing === "target";
}

export function isBlockedCompany(company: Company): company is BlockedCompany {
  return company.standing === "blocked";
}
