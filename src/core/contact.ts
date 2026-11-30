import type { JobAd } from "./job-ad";

export type ContactStatus = "New" | "Contacted" | "Accepted" | "Replied" | "Follow Up" | "Dismissed";

export type ContactPerson = {
  name: string;
  title: string | null;
  email: string | null;
  phone: string | null;
};

export type IdentifiedContactPerson = ContactPerson & {
  identityKey: string;
};

export type Contact = ContactPerson & {
  id: number;
  status: ContactStatus;
  foundAt: string;
};

export type AdContact = Contact & {
  jobAds: JobAd[];
};

export type HistoryContact = Contact & {
  jobAds: JobAd[];
};

function normalizeWhitespace(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

function blankToNull(text: string | null): string | null {
  const normalized = text === null ? "" : normalizeWhitespace(text);
  return normalized === "" ? null : normalized;
}

function identityKeyOf(person: ContactPerson, employerName: string): string {
  if (person.email) return `email:${person.email.toLowerCase()}`;
  return `name:${person.name.toLowerCase()}|employer:${normalizeWhitespace(employerName).toLowerCase()}`;
}

export function identifyContactPerson(person: ContactPerson, employerName: string): IdentifiedContactPerson | null {
  const cleaned: ContactPerson = {
    name: normalizeWhitespace(person.name),
    title: blankToNull(person.title),
    email: blankToNull(person.email),
    phone: blankToNull(person.phone),
  };
  if (cleaned.name === "") return null;
  return { ...cleaned, identityKey: identityKeyOf(cleaned, employerName) };
}
