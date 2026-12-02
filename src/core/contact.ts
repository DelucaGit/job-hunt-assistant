import type { JobAd } from "./job-ad";
import type { Channel } from "./message-draft";

export type ContactStatus = "New" | "Contacted" | "Accepted" | "Replied" | "Follow Up" | "Dismissed";

export type FollowUpReason = "No reply" | "Connection request not accepted";

export type ContactPerson = {
  name: string;
  title: string | null;
  email: string | null;
  phone: string | null;
};

export type IdentifiedContactPerson = ContactPerson & {
  identityKey: string;
};

export type ContactResearchFact = {
  fact: string;
  sourceUrl: string;
};

export type ContactProfile = {
  linkedInUrl: string | null;
  research: ContactResearchFact[];
};

export type FoundContact = ContactPerson & ContactProfile;

export type IdentifiedFoundContact = IdentifiedContactPerson & ContactProfile;

export const coldContactRoles = ["developer manager", "tech lead", "it recruiter", "developer"] as const;

export type ColdContactRole = (typeof coldContactRoles)[number];

export type FoundColdContact = FoundContact & {
  role: ColdContactRole;
};

export type Contact = FoundContact & {
  id: number;
  companyName: string;
  status: ContactStatus;
  foundAt: string;
  statusChangedAt: string;
  acceptedAt: string | null;
  followUpReason: FollowUpReason | null;
  latestSentChannel: Channel | null;
  isUnseen: boolean;
};

export type ContactStatusRecord = Pick<Contact, "status" | "statusChangedAt" | "acceptedAt" | "followUpReason">;

export type ColdContact = Contact & {
  jobAds: JobAd[];
};

export type AdContact = Contact & {
  jobAds: JobAd[];
};

export type HistoryContact = Contact & {
  jobAds: JobAd[];
};

export type TimedContact = HistoryContact & {
  daysSinceStatusChange: number;
};

export function preferredColdContactsFirst(first: FoundColdContact, second: FoundColdContact): number {
  return coldContactRoles.indexOf(first.role) - coldContactRoles.indexOf(second.role);
}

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

export class InvalidEmailAddressError extends Error {}

const emailAddressPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validEmailAddress(text: string): string {
  const email = text.trim();
  if (!emailAddressPattern.test(email)) throw new InvalidEmailAddressError(`"${email}" is not an email address.`);
  return email;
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
