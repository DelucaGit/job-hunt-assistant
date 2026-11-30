"use server";

import { revalidatePath } from "next/cache";
import { sharedAppCore } from "@/composition/shared-app-core";
import type { Channel, MessageDraft, MessageLanguage } from "@/core";

export type EditableDraft = {
  subject: string;
  body: string;
};

export type ShownDraft = EditableDraft & {
  channel: Channel;
  language: MessageLanguage;
};

export type DraftRewriteChoice = {
  instruction?: string;
  channel?: Channel;
  language?: MessageLanguage;
};

export type GenerateDraftResult = { status: "ready"; draft: ShownDraft } | { status: "failed"; message: string };

export type SavePastedProfileResult = { status: "saved" } | { status: "failed"; message: string };

export type MarkSentResult = { status: "sent" } | { status: "failed"; message: string };

const draftFailedMessage = "Could not write a Message Draft right now. Try again later.";
const markSentFailedMessage = "Could not save the Sent Message. Try again.";
const pastedProfileFailedMessage = "Could not save the Pasted Profile. Try again.";

function shownDraftOf({ subject, body, channel, language }: MessageDraft): ShownDraft {
  return { subject, body, channel, language };
}

async function readyDraftOrFailure(writeDraft: () => Promise<MessageDraft>): Promise<GenerateDraftResult> {
  try {
    return { status: "ready", draft: shownDraftOf(await writeDraft()) };
  } catch (error) {
    console.error("Message Draft failed", error);
    return { status: "failed", message: draftFailedMessage };
  }
}

export async function generateMessageDraft(contactId: number): Promise<GenerateDraftResult> {
  return readyDraftOrFailure(() => sharedAppCore().generateMessageDraft(contactId));
}

export async function rewriteMessageDraft(
  contactId: number,
  currentDraft: EditableDraft,
  choice: DraftRewriteChoice,
): Promise<GenerateDraftResult> {
  return readyDraftOrFailure(() =>
    sharedAppCore().rewriteMessageDraft(contactId, {
      ...choice,
      currentDraft: { subject: currentDraft.subject, body: currentDraft.body },
    }),
  );
}

export async function savePastedProfile(contactId: number, text: string): Promise<SavePastedProfileResult> {
  try {
    sharedAppCore().savePastedProfile(contactId, text);
    return { status: "saved" };
  } catch (error) {
    console.error("Saving the Pasted Profile failed", error);
    return { status: "failed", message: pastedProfileFailedMessage };
  }
}

export async function markMessageSent(contactId: number, finalMessage: EditableDraft): Promise<MarkSentResult> {
  try {
    sharedAppCore().markSent(contactId, { subject: finalMessage.subject, body: finalMessage.body });
  } catch (error) {
    console.error("Saving the Sent Message failed", error);
    return { status: "failed", message: markSentFailedMessage };
  }
  revalidatePath("/", "layout");
  return { status: "sent" };
}
