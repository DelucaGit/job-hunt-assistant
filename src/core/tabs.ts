import { withoutBlockedCompanies, withoutBlockedJobAds } from "./company-directory";
import type { CompanyDirectory } from "./company-directory";
import type { AdContact, ColdContact, HistoryContact } from "./contact";
import { belongsInTabs } from "./contact-status";
import type { ContactTracking } from "./contact-tracking";
import type { OrphanAd } from "./job-ad";
import type { Storage } from "./ports";
import type { Profiles } from "./profiles";

export type StartTab = "Follow Up" | "Ad Contacts";

export type Tabs = {
  startTab(): StartTab;
  orphanAds(): OrphanAd[];
  adContacts(): AdContact[];
  coldContacts(): ColdContact[];
  followUp(): HistoryContact[];
  contactHistory(): HistoryContact[];
};

export type TabsDependencies = {
  storage: Storage;
  companies: CompanyDirectory;
  profiles: Profiles;
  contacts: ContactTracking;
};

export function createTabs(dependencies: TabsDependencies): Tabs {
  const { storage, companies, profiles, contacts } = dependencies;

  function visibleContacts(): HistoryContact[] {
    return withoutBlockedCompanies(storage.listAllContacts(), companies.blockedFilter());
  }

  function followUp(): HistoryContact[] {
    contacts.enterDueFollowUps();
    const ranking = profiles.ranking();
    return visibleContacts()
      .filter((contact) => contact.status === "Follow Up")
      .map((contact) => ({ ...contact, jobAds: contact.jobAds.sort(ranking.compareJobAds) }))
      .sort((first, second) => first.statusChangedAt.localeCompare(second.statusChangedAt));
  }

  return {
    startTab() {
      return followUp().length > 0 ? "Follow Up" : "Ad Contacts";
    },

    orphanAds() {
      return withoutBlockedJobAds(storage.listOrphanAds(), companies.blockedFilter()).sort(
        profiles.ranking().compareJobAds,
      );
    },

    adContacts() {
      contacts.enterDueFollowUps();
      const ranking = profiles.ranking();
      return withoutBlockedCompanies(storage.listAdContacts(), companies.blockedFilter())
        .filter((contact) => contact.status === "New" && contact.jobAds.length > 0)
        .map((contact) => ({ ...contact, jobAds: contact.jobAds.sort(ranking.compareJobAds) }))
        .sort(ranking.compareAdContacts);
    },

    coldContacts() {
      contacts.enterDueFollowUps();
      const ranking = profiles.ranking();
      return visibleContacts()
        .filter((contact) => contact.jobAds.length === 0 && contact.status === "New")
        .map(({ jobAds: _noJobAds, ...contact }) => contact)
        .sort((first, second) =>
          ranking.compareCompanies(
            companies.whereaboutsOf(first.companyName),
            companies.whereaboutsOf(second.companyName),
          ),
        );
    },

    followUp,

    contactHistory() {
      contacts.enterDueFollowUps();
      return visibleContacts().filter((contact) => !belongsInTabs(contact.status));
    },
  };
}
