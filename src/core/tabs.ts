import { withoutBlockedCompanies, withoutBlockedJobAds } from "./company-directory";
import type { CompanyDirectory } from "./company-directory";
import type { AdContact, ColdContact, HistoryContact, TimedContact } from "./contact";
import { belongsInTabs, wholeDaysSinceStatusChange } from "./contact-status";
import type { ContactTracking } from "./contact-tracking";
import type { OrphanAd } from "./job-ad";
import type { Clock, Storage } from "./ports";
import type { Profiles } from "./profiles";

export type TabName = "Follow Up" | "Ad Contacts" | "Cold Contacts" | "Orphan Ads" | "History";

export type StartTab = Extract<TabName, "Follow Up" | "Ad Contacts">;

export type ContactTabName = Exclude<TabName, "Orphan Ads">;

export type CountedTabName = Exclude<TabName, "History">;

export type TabCount = { total: number; unseen: number };

export type TabCounts = Record<CountedTabName, TabCount>;

export type Tabs = {
  startTab(): StartTab;
  tabCounts(): TabCounts;
  contactTabOf(contactId: number): ContactTabName | null;
  orphanAds(): OrphanAd[];
  orphanAd(jobAdId: number): OrphanAd | null;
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

function countOf(items: { isUnseen: boolean }[]): TabCount {
  return { total: items.length, unseen: items.filter((item) => item.isUnseen).length };
}

export function createTabs(dependencies: TabsDependencies): Tabs {
  const { storage, companies, profiles, contacts, clock } = dependencies;

  function visibleContacts(): HistoryContact[] {
    return withoutBlockedCompanies(storage.listAllContacts(), companies.blockedFilter());
  }

  function timed(contact: HistoryContact): TimedContact {
    return { ...contact, daysSinceStatusChange: wholeDaysSinceStatusChange(contact, clock.now()) };
  }

  function orphanAds(): OrphanAd[] {
    return withoutBlockedJobAds(storage.listOrphanAds(), companies.blockedFilter()).sort(
      profiles.ranking().compareJobAds,
    );
  }

  function adContacts(): AdContact[] {
    const ranking = profiles.ranking();
    return withoutBlockedCompanies(storage.listAdContacts(), companies.blockedFilter())
      .filter((contact) => contact.status === "New" && contact.jobAds.length > 0)
      .map((contact) => ({ ...contact, jobAds: contact.jobAds.sort(ranking.compareJobAds) }))
      .sort(ranking.compareAdContacts);
  }

  function coldContacts(): ColdContact[] {
    const ranking = profiles.ranking();
    return visibleContacts()
      .filter((contact) => contact.jobAds.length === 0 && contact.status === "New")
      .sort((first, second) =>
        ranking.compareCompanies(companies.whereaboutsOf(first.companyName), companies.whereaboutsOf(second.companyName)),
      );
  }

  function followUp(): TimedContact[] {
    const ranking = profiles.ranking();
    return visibleContacts()
      .filter((contact) => contact.status === "Follow Up")
      .map((contact) => ({ ...contact, jobAds: contact.jobAds.sort(ranking.compareJobAds) }))
      .sort((first, second) => first.statusChangedAt.localeCompare(second.statusChangedAt))
      .map(timed);
  }

  function contactHistory(): TimedContact[] {
    return visibleContacts()
      .filter((contact) => !belongsInTabs(contact.status))
      .sort((first, second) => second.statusChangedAt.localeCompare(first.statusChangedAt))
      .map(timed);
  }

  function afterEnteringDueFollowUps<Result>(list: () => Result): () => Result {
    return () => {
      contacts.enterDueFollowUps();
      return list();
    };
  }

  const contactsInTab: Record<ContactTabName, () => { id: number }[]> = {
    "Follow Up": followUp,
    "Ad Contacts": adContacts,
    "Cold Contacts": coldContacts,
    History: contactHistory,
  };

  return {
    startTab: afterEnteringDueFollowUps(() => (followUp().length > 0 ? "Follow Up" : "Ad Contacts")),

    tabCounts: afterEnteringDueFollowUps(() => ({
      "Follow Up": countOf(followUp()),
      "Ad Contacts": countOf(adContacts()),
      "Cold Contacts": countOf(coldContacts()),
      "Orphan Ads": countOf(orphanAds()),
    })),

    contactTabOf(contactId) {
      contacts.enterDueFollowUps();
      const tabNames = Object.keys(contactsInTab) as ContactTabName[];
      return tabNames.find((name) => contactsInTab[name]().some((contact) => contact.id === contactId)) ?? null;
    },

    orphanAds,

    orphanAd(jobAdId) {
      return orphanAds().find((ad) => ad.id === jobAdId) ?? null;
    },

    adContacts: afterEnteringDueFollowUps(adContacts),
    coldContacts: afterEnteringDueFollowUps(coldContacts),
    followUp: afterEnteringDueFollowUps(followUp),
    contactHistory: afterEnteringDueFollowUps(contactHistory),
  };
}
