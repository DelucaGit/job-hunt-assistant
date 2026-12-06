import type { AboutMe } from "./about-me";
import type { Contact, ContactPerson, ContactResearchFact, ContactStatus } from "./contact";
import { awaitsConnectionAcceptance } from "./contact-status";
import type { JobAd } from "./job-ad";
import type { TargetProfile } from "./target-profile";
import type { VoiceExample } from "./voice";

export const channels = ["Email", "Connection Note", "LinkedIn Message"] as const;

export type Channel = (typeof channels)[number];

export const messageLanguages = ["Swedish", "English", "Spanish", "Arabic"] as const;

export type MessageLanguage = (typeof messageLanguages)[number];

type DetectableLanguage = Extract<MessageLanguage, "Swedish" | "English">;

export type WrittenMessage = {
  subject: string;
  body: string;
};

export type DraftRewriteRequest = {
  currentDraft: WrittenMessage;
  instruction: string | null;
};

export type MessageDraftRequest = {
  channel: Channel;
  language: MessageLanguage;
  aboutMe: AboutMe;
  targetProfile: TargetProfile;
  contact: ContactPerson;
  jobAds: JobAd[];
  contactResearch?: ContactResearchFact[];
  pastedProfile?: string;
  voiceExamples?: VoiceExample[];
  rewrite?: DraftRewriteRequest;
  maximumLength?: number;
  earlierMessagesToContact?: EarlierMessage[];
};

export type EarlierMessage = {
  channel: Channel;
  subject: string;
  body: string;
  sentAt: string;
};

/** A Channel chosen by the user over the one the drafting rule would pick, as when contacting by Email. */
export type DraftGeneration = {
  channel?: Channel;
};

export type DraftRewrite = {
  currentDraft: WrittenMessage;
  instruction?: string;
  channel?: Channel;
  language?: MessageLanguage;
};

export type MessageDraft = WrittenMessage & {
  contactId: number;
  channel: Channel;
  language: MessageLanguage;
  generatedAt: string;
};

export type FinalMessage = WrittenMessage;

export type SentMessage = {
  id: number;
  contactId: number;
  channel: Channel;
  language: MessageLanguage;
  subject: string;
  body: string;
  draftBody: string;
  sentAt: string;
  /** The Message-ID Gmail accepted an Email sent from the app under; null when recorded through "I've sent it". */
  messageId: string | null;
};

export const defaultMessageLanguage: MessageLanguage = "Swedish";

const minimumMarkerWords = 3;

const markerWordsByLanguage: Record<DetectableLanguage, Set<string>> = {
  Swedish: new Set(["och", "att", "som", "för", "med", "är", "på", "vi", "du", "av", "till", "har", "en", "ett", "det", "inom", "hos", "dig", "oss", "vår", "våra"]),
  English: new Set(["and", "the", "to", "of", "for", "with", "is", "are", "we", "you", "our", "your", "in", "will", "be", "as", "an", "this", "that", "have"]),
};

function wordsOf(text: string): string[] {
  return text.toLowerCase().match(/\p{L}+/gu) ?? [];
}

function markerCount(words: string[], language: DetectableLanguage): number {
  const markers = markerWordsByLanguage[language];
  return words.filter((word) => markers.has(word)).length;
}

export function detectLanguage(text: string): MessageLanguage | null {
  const words = wordsOf(text);
  const swedish = markerCount(words, "Swedish");
  const english = markerCount(words, "English");
  if (Math.max(swedish, english) < minimumMarkerWords) return null;
  return swedish >= english ? "Swedish" : "English";
}

function jobAdLanguage(jobAds: JobAd[]): MessageLanguage | null {
  for (const jobAd of jobAds) {
    const language = jobAd.description ? detectLanguage(jobAd.description) : null;
    if (language !== null) return language;
  }
  return null;
}

export function chooseMessageLanguage(jobAds: JobAd[], contactProfileText: string | null): MessageLanguage {
  return (
    jobAdLanguage(jobAds) ??
    (contactProfileText ? detectLanguage(contactProfileText) : null) ??
    defaultMessageLanguage
  );
}

export const connectionNoteMaximumLength = 200;

const draftableStatuses: ContactStatus[] = ["New", "Follow Up", "Accepted"];

type DraftTarget = Pick<Contact, "status" | "email" | "acceptedAt" | "latestSentChannel">;

export function draftChannelFor(contact: DraftTarget): Channel | null {
  if (!draftableStatuses.includes(contact.status)) return null;
  if (contact.status === "Accepted") return "LinkedIn Message";
  if (contact.email !== null) return "Email";
  if (contact.acceptedAt !== null || contact.latestSentChannel === "LinkedIn Message") return "LinkedIn Message";
  if (awaitsConnectionAcceptance(contact)) return null;
  return "Connection Note";
}

export function maximumLengthOf(channel: Channel): number | undefined {
  return channel === "Connection Note" ? connectionNoteMaximumLength : undefined;
}

export function hasSubject(channel: Channel): boolean {
  return channel === "Email";
}
