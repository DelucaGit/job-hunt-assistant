import type { Contact, JobAd, JobHuntCore } from "@/core";

export type ContactWithJobAds = Contact & { jobAds?: JobAd[]; daysSinceStatusChange?: number };

export type ContactTabSlug = "follow-up" | "ad-contacts" | "cold-contacts" | "history";

export type ContactTab = {
  slug: ContactTabSlug;
  label: string;
  emptyMessage: string;
  showsStatusDots: boolean;
  contactsIn: (core: JobHuntCore) => ContactWithJobAds[];
};

export const contactTabs: Record<ContactTabSlug, ContactTab> = {
  "follow-up": {
    slug: "follow-up",
    label: "Follow Up",
    emptyMessage: "No Contacts need a Follow Up right now.",
    showsStatusDots: false,
    contactsIn: (core) => core.followUp(),
  },
  "ad-contacts": {
    slug: "ad-contacts",
    label: "Ad Contacts",
    emptyMessage: "No Ad Contacts yet.",
    showsStatusDots: false,
    contactsIn: (core) => core.adContacts(),
  },
  "cold-contacts": {
    slug: "cold-contacts",
    label: "Cold Contacts",
    emptyMessage: "No Cold Contacts yet.",
    showsStatusDots: false,
    contactsIn: (core) => core.coldContacts(),
  },
  history: {
    slug: "history",
    label: "History",
    emptyMessage: "No Contacted, Accepted or Replied Contacts yet.",
    showsStatusDots: true,
    contactsIn: (core) => core.contactHistory(),
  },
};

export function contactTabPath(slug: ContactTabSlug): string {
  return `/${slug}`;
}

export function contactDetailPath(slug: ContactTabSlug, contactId: number): string {
  return `${contactTabPath(slug)}/${contactId}`;
}

export function isContactTabSlug(value: string): value is ContactTabSlug {
  return Object.hasOwn(contactTabs, value);
}
