import type { Contact, HistoryContact } from "./contact";
import { statusAfterSending } from "./contact-status";
import type { ContactTracking } from "./contact-tracking";
import { chooseMessageLanguage, draftChannelFor, hasSubject, maximumLengthOf } from "./message-draft";
import type {
  Channel,
  DraftGeneration,
  DraftRewrite,
  DraftRewriteRequest,
  FinalMessage,
  MessageDraft,
  MessageDraftRequest,
  MessageLanguage,
  SentMessage,
  WrittenMessage,
} from "./message-draft";
import type { Clock, MailSender, MessageWriter, Storage } from "./ports";
import type { Profiles } from "./profiles";
import { EmailSentButNotRecordedError, SendingAccountNotSetUpError } from "./sending-account";
import { chooseVoiceExamples, recentSentMessagesForVoice } from "./voice";

export type MessageDrafting = {
  generate(contactId: number, generation?: DraftGeneration): Promise<MessageDraft>;
  rewrite(contactId: number, rewrite: DraftRewrite): Promise<MessageDraft>;
  draftOf(contactId: number): MessageDraft | null;
  markSent(contactId: number, finalMessage: FinalMessage): void;
  emailRecipientOf(contact: Contact): string | null;
  sendEmail(contactId: number, finalMessage: FinalMessage): Promise<void>;
  sentMessages(contactId: number): SentMessage[];
  pastedProfile(contactId: number): string | null;
  savePastedProfile(contactId: number, text: string): void;
};

export type MessageDraftingDependencies = {
  messageWriter: MessageWriter;
  mailSender?: MailSender;
  clock: Clock;
  storage: Storage;
  profiles: Profiles;
  contacts: ContactTracking;
};

type DraftChoice = {
  channel: Channel;
  language: MessageLanguage;
  rewrite?: DraftRewriteRequest;
};

export function createMessageDrafting(dependencies: MessageDraftingDependencies): MessageDrafting {
  const { messageWriter, mailSender, clock, storage, profiles, contacts } = dependencies;

  function existingMessageDraft(contactId: number): MessageDraft {
    const draft = storage.findMessageDraft(contactId);
    if (draft === null) throw new Error(`Contact ${contactId} has no Message Draft.`);
    return draft;
  }

  function draftChannelOf(contact: HistoryContact): Channel {
    const channel = draftChannelFor(contact);
    if (channel === null) throw new Error(`No Message Draft can be written for Contact ${contact.id} now.`);
    return channel;
  }

  function draftChoiceByRule(contact: HistoryContact, pastedProfile: string | null): DraftChoice {
    return {
      channel: draftChannelOf(contact),
      language: chooseMessageLanguage(contact.jobAds, pastedProfile),
    };
  }

  function draftChoiceForRewrite(contactId: number, rewrite: DraftRewrite): DraftChoice {
    const draft = existingMessageDraft(contactId);
    const instruction = rewrite.instruction?.trim() || null;
    return {
      channel: rewrite.channel ?? draft.channel,
      language: rewrite.language ?? draft.language,
      rewrite: { currentDraft: rewrite.currentDraft, instruction },
    };
  }

  async function writeWithinLength(request: MessageDraftRequest): Promise<WrittenMessage> {
    const fits = (written: WrittenMessage) =>
      request.maximumLength === undefined || written.body.length <= request.maximumLength;
    const first = await messageWriter.writeMessage(request);
    if (fits(first)) return first;
    const second = await messageWriter.writeMessage(request);
    if (fits(second)) return second;
    throw new Error(`The ${request.channel} is longer than ${request.maximumLength} characters.`);
  }

  async function writeMessageDraft(
    contact: HistoryContact,
    pastedProfile: string | null,
    choice: DraftChoice,
  ): Promise<MessageDraft> {
    const { channel, language, rewrite } = choice;
    const written = await writeWithinLength({
      channel,
      language,
      aboutMe: profiles.aboutMe(),
      targetProfile: profiles.targetProfile(),
      contact: { name: contact.name, title: contact.title, email: contact.email, phone: contact.phone },
      jobAds: contact.jobAds,
      contactResearch: contact.research,
      pastedProfile: pastedProfile ?? undefined,
      voiceExamples: chooseVoiceExamples(storage.listRecentSentMessages(recentSentMessagesForVoice)),
      rewrite,
      maximumLength: maximumLengthOf(channel),
      earlierMessagesToContact: storage
        .listSentMessages(contact.id)
        .map(({ channel, subject, body, sentAt }) => ({ channel, subject, body, sentAt })),
    });
    const subject = hasSubject(channel) ? written.subject : "";
    return { subject, body: written.body, contactId: contact.id, channel, language, generatedAt: clock.now().toISOString() };
  }

  async function writeAndSaveMessageDraft(
    contact: HistoryContact,
    pastedProfile: string | null,
    choice: DraftChoice,
  ): Promise<MessageDraft> {
    const draft = await writeMessageDraft(contact, pastedProfile, choice);
    storage.saveMessageDraft(draft);
    contacts.recordActivity(contact.id);
    return draft;
  }

  /** The one rule for who can be emailed: sending is set up, the address is known and a draft can be written now. */
  function emailRecipientOf(contact: Contact): string | null {
    if (mailSender === undefined || draftChannelFor(contact) === null) return null;
    return contact.email;
  }

  function recordSent(contactId: number, finalMessage: FinalMessage, messageId: string | null): void {
    const sentAt = clock.now().toISOString();
    const newStatus = statusAfterSending(contacts.existingContact(contactId), sentAt);
    const draft = existingMessageDraft(contactId);
    storage.recordSentMessage(
      {
        contactId,
        channel: draft.channel,
        language: draft.language,
        subject: finalMessage.subject,
        body: finalMessage.body,
        draftBody: draft.body,
        sentAt,
        messageId,
      },
      newStatus,
    );
    contacts.recordActivity(contactId);
  }

  return {
    generate(contactId, generation = {}) {
      const contact = contacts.existingContact(contactId);
      const pastedProfile = storage.findPastedProfile(contactId);
      const byRule = draftChoiceByRule(contact, pastedProfile);
      return writeAndSaveMessageDraft(contact, pastedProfile, { ...byRule, channel: generation.channel ?? byRule.channel });
    },

    rewrite(contactId, rewrite) {
      const contact = contacts.existingContact(contactId);
      const choice = draftChoiceForRewrite(contactId, rewrite);
      return writeAndSaveMessageDraft(contact, storage.findPastedProfile(contactId), choice);
    },

    draftOf(contactId) {
      return storage.findMessageDraft(contactId);
    },

    markSent(contactId, finalMessage) {
      recordSent(contactId, finalMessage, null);
    },

    emailRecipientOf,

    async sendEmail(contactId, finalMessage) {
      if (mailSender === undefined) throw new SendingAccountNotSetUpError();
      const contact = contacts.existingContact(contactId);
      const draft = existingMessageDraft(contactId);
      if (draft.channel !== "Email") throw new Error(`Contact ${contactId}'s Message Draft is a ${draft.channel}, not an Email.`);
      const to = emailRecipientOf(contact);
      if (to === null) throw new Error(`Contact ${contactId} cannot be sent an Email now.`);
      const messageId = await mailSender.sendEmail({ to, subject: finalMessage.subject, body: finalMessage.body });
      try {
        recordSent(contactId, finalMessage, messageId);
      } catch (error) {
        throw new EmailSentButNotRecordedError({ cause: error });
      }
    },

    sentMessages(contactId) {
      return storage.listSentMessages(contactId).reverse();
    },

    pastedProfile(contactId) {
      return storage.findPastedProfile(contactId);
    },

    savePastedProfile(contactId, text) {
      contacts.existingContact(contactId);
      const trimmed = text.trim();
      if (trimmed === "") storage.deletePastedProfile(contactId);
      else storage.savePastedProfile(contactId, trimmed, clock.now().toISOString());
      contacts.recordActivity(contactId);
    },
  };
}
