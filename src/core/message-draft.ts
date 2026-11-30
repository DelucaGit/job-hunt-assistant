import type { AboutMe } from "./about-me";
import type { ContactPerson, ContactResearchFact } from "./contact";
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

export function chooseChannel(contact: ContactPerson): Channel {
  if (contact.email === null) {
    throw new Error("A Message Draft needs a known email address for now.");
  }
  return "Email";
}
