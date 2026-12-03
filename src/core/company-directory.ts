import { cleanFoundCompany, companyKeyOf, isBlockedCompany, isTargetCompany } from "./company";
import type { BlockedCompany, Company, CompanyOrigin, FoundCompany, TargetCompany } from "./company";
import type { Contact } from "./contact";
import type { JobAd } from "./job-ad";
import type { Storage } from "./ports";

export type BlockedCompanyFilter = {
  isBlocked(companyName: string): boolean;
};

export type CompanyDirectory = {
  blockedFilter(): BlockedCompanyFilter;
  targetCompanies(): TargetCompany[];
  blockedCompanies(): BlockedCompany[];
  whereaboutsOf(companyName: string): FoundCompany;
  hasSeededCompanies(): boolean;
  addFoundCompany(found: FoundCompany, origin: Exclude<CompanyOrigin, "user">): void;
  makeTarget(found: FoundCompany): void;
  block(companyName: string): void;
  remove(companyId: number): void;
  markColdContactsSearched(companyId: number, searchedAt: string): void;
};

function isAddedByHand(jobAd: Pick<JobAd, "source">): boolean {
  return jobAd.source === "manual";
}

export function withoutBlockedJobAds<Visible extends Pick<JobAd, "employerName" | "source">>(
  jobAds: Visible[],
  blocked: BlockedCompanyFilter,
): Visible[] {
  return jobAds.filter((jobAd) => isAddedByHand(jobAd) || !blocked.isBlocked(jobAd.employerName));
}

export function withoutBlockedCompanies<Visible extends Pick<Contact, "companyName"> & { jobAds: JobAd[] }>(
  contacts: Visible[],
  blocked: BlockedCompanyFilter,
): Visible[] {
  return contacts
    .filter((contact) => contact.jobAds.some(isAddedByHand) || !blocked.isBlocked(contact.companyName))
    .map((contact) => ({ ...contact, jobAds: withoutBlockedJobAds(contact.jobAds, blocked) }));
}

function requireCleanCompany(found: FoundCompany): FoundCompany {
  const company = cleanFoundCompany(found);
  if (company === null) throw new Error("A company needs a name.");
  return company;
}

export function createCompanyDirectory(storage: Storage): CompanyDirectory {
  function companiesByKey(): Map<string, Company> {
    return new Map(storage.listCompanies().map((company) => [companyKeyOf(company.name), company]));
  }

  function saveUserStanding(found: FoundCompany, standing: "target" | "blocked"): void {
    const company = requireCleanCompany(found);
    storage.saveCompanyStanding(company, companyKeyOf(company.name), "user", standing);
  }

  return {
    blockedFilter() {
      const blockedKeys = new Set(
        storage
          .listCompanies()
          .filter(isBlockedCompany)
          .map((company) => companyKeyOf(company.name)),
      );
      return { isBlocked: (companyName) => blockedKeys.has(companyKeyOf(companyName)) };
    },

    targetCompanies() {
      return storage.listCompanies().filter(isTargetCompany);
    },

    blockedCompanies() {
      return storage
        .listCompanies()
        .filter(isBlockedCompany)
        .sort((first, second) => first.name.localeCompare(second.name, "sv"));
    },

    whereaboutsOf(companyName) {
      return companiesByKey().get(companyKeyOf(companyName)) ?? { name: companyName, location: null, remote: false };
    },

    hasSeededCompanies() {
      return storage.listCompanies().some((company) => company.origin === "seed");
    },

    addFoundCompany(found, origin) {
      const company = cleanFoundCompany(found);
      if (company) storage.addCompanyIfNew(company, companyKeyOf(company.name), origin);
    },

    makeTarget(found) {
      saveUserStanding(found, "target");
    },

    block(companyName) {
      saveUserStanding({ name: companyName, location: null, remote: false }, "blocked");
    },

    remove(companyId) {
      if (storage.findCompany(companyId) === null) throw new Error(`Company ${companyId} does not exist.`);
      storage.setCompanyStanding(companyId, "removed");
    },

    markColdContactsSearched(companyId, searchedAt) {
      storage.markColdContactsSearched(companyId, searchedAt);
    },
  };
}
