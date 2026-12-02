import type { Contact, ContactStatus, ContactTabName, JobAd, JobHuntCore } from "@/core";
import { tabs } from "../tabs";
import type { TabSlug } from "../tabs";

export type ContactWithJobAds = Contact & { jobAds?: JobAd[]; daysSinceStatusChange?: number };

export type ContactTabSlug = TabSlug<ContactTabName>;

type ContactTabDetails = {
  emptyMessage: string;
  showsStatusDots: boolean;
  statusFilters: ContactStatus[];
  contactsIn: (core: JobHuntCore) => ContactWithJobAds[];
};

export type ContactTab = ContactTabDetails & {
  label: ContactTabName;
  slug: ContactTabSlug;
};

const contactTabDetails: Record<ContactTabName, ContactTabDetails> = {
  "Follow Up": {
    emptyMessage: "No Contacts need a Follow Up right now.",
    showsStatusDots: false,
    statusFilters: [],
    contactsIn: (core) => core.followUp(),
  },
  "Ad Contacts": {
    emptyMessage: "No Ad Contacts yet.",
    showsStatusDots: false,
    statusFilters: [],
    contactsIn: (core) => core.adContacts(),
  },
  "Cold Contacts": {
    emptyMessage: "No Cold Contacts yet.",
    showsStatusDots: false,
    statusFilters: [],
    contactsIn: (core) => core.coldContacts(),
  },
  History: {
    emptyMessage: "No Contacted, Accepted or Replied Contacts yet.",
    showsStatusDots: true,
    statusFilters: ["Contacted", "Accepted", "Replied"],
    contactsIn: (core) => core.contactHistory(),
  },
};

const contactTabNames = Object.keys(contactTabDetails) as ContactTabName[];

export function contactTabNamed(name: ContactTabName): ContactTab {
  return { ...contactTabDetails[name], label: name, slug: tabs[name].slug };
}

export function isContactTabSlug(value: string): value is ContactTabSlug {
  return contactTabNames.some((name) => tabs[name].slug === value);
}

export function knownContactTabPath(slug: string): string {
  if (!isContactTabSlug(slug)) throw new Error(`Unknown contact tab: ${slug}`);
  return contactTabPath(slug);
}

export function contactTabWithSlug(slug: string): ContactTab {
  const name = contactTabNames.find((candidate) => tabs[candidate].slug === slug);
  if (name === undefined) throw new Error(`Unknown contact tab: ${slug}`);
  return contactTabNamed(name);
}

export function contactTabPath(slug: ContactTabSlug): string {
  return `/${slug}`;
}

export function contactDetailPath(slug: ContactTabSlug, contactId: number): string {
  return `${contactTabPath(slug)}/${contactId}`;
}

export const statusFilterParam = "status";

export function chosenStatusFilter(statusFilters: ContactStatus[], value: string | null): ContactStatus | null {
  return statusFilters.find((status) => status === value) ?? null;
}
