import { withoutBlockedCompanies, withoutBlockedJobAds } from "./company-directory";
import type { CompanyDirectory } from "./company-directory";
import type { AdContact, ColdContact, HistoryContact, TimedContact } from "./contact";
import { belongsInTabs, wholeDaysSinceStatusChange } from "./contact-status";
import type { ContactTracking } from "./contact-tracking";
import type { OrphanAd } from "./job-ad";
import type { Clock, Storage } from "./ports";
import type { Profiles } from "./profiles";

export type StartTab = "Follow Up" | "Ad Contacts";

export type ContactTabName = "Follow Up" | "Ad Contacts" | "Cold Contacts" | "History";

export type TabCounts = {
  followUp: number;
  adContacts: number;
  coldContacts: number;
  orphanAds: number;
};

export type UnseenCounts = {
  followUp: number;
  adContacts: number;
  coldContacts: number;
  orphanAds: number;
};

export type Tabs = {
  startTab(): StartTab;
  tabCounts(): TabCounts;
  contactTabOf(contactId: number): ContactTabName | null;
  unseenCounts(): UnseenCounts;
  orphanAds(): OrphanAd[];
  adContacts(): AdContact[];
  coldContacts(): ColdContact[];
  followUp(): TimedContact[];
  contactHistory(): TimedContact[];
};

export type TabsDependencies = {
  storage: Storage;
  companies: CompanyDirectory;
  profiles: Profiles;
  contacts: ContactTracking;
  clock: Clock;
};

function countUnseen(items: { isUnseen: boolean }[]): number {
  return items.filter((item) => item.isUnseen).length;
}

export function createTabs(dependencies: TabsDependencies): Tabs {
  const { storage, companies, profiles, contacts, clock } = dependencies;

  function visibleContacts(): HistoryContact[] {
    return withoutBlockedCompanies(storage.listAllContacts(), companies.blockedFilter());
  }

  function timed(contact: HistoryContact): TimedContact {
    return { ...contact, daysSinceStatusChange: wholeDaysSinceStatusChange(contact, clock.now()) };
  }

  const tabs: Tabs = {
    startTab() {
      return tabs.followUp().length > 0 ? "Follow Up" : "Ad Contacts";
    },

    tabCounts() {
      return {
        followUp: tabs.followUp().length,
        adContacts: tabs.adContacts().length,
        coldContacts: tabs.coldContacts().length,
        orphanAds: tabs.orphanAds().length,
      };
    },

    contactTabOf(contactId) {
      const contactsByTab: [ContactTabName, () => { id: number }[]][] = [
        ["Follow Up", tabs.followUp],
        ["Ad Contacts", tabs.adContacts],
        ["Cold Contacts", tabs.coldContacts],
        ["History", tabs.contactHistory],
      ];
      const found = contactsByTab.find(([, contactsIn]) => contactsIn().some((contact) => contact.id === contactId));
      return found === undefined ? null : found[0];
    },

    unseenCounts() {
      return {
        followUp: countUnseen(tabs.followUp()),
        adContacts: countUnseen(tabs.adContacts()),
        coldContacts: countUnseen(tabs.coldContacts()),
        orphanAds: countUnseen(tabs.orphanAds()),
      };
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

    followUp() {
      contacts.enterDueFollowUps();
      const ranking = profiles.ranking();
      return visibleContacts()
        .filter((contact) => contact.status === "Follow Up")
        .map((contact) => ({ ...contact, jobAds: contact.jobAds.sort(ranking.compareJobAds) }))
        .sort((first, second) => first.statusChangedAt.localeCompare(second.statusChangedAt))
        .map(timed);
    },

    contactHistory() {
      contacts.enterDueFollowUps();
      return visibleContacts()
        .filter((contact) => !belongsInTabs(contact.status))
        .sort((first, second) => second.statusChangedAt.localeCompare(first.statusChangedAt))
        .map(timed);
    },
  };

  return tabs;
}
