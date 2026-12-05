"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { sharedAppCore } from "@/composition/shared-app-core";
import { EmailSentButNotRecordedError } from "@/core";
import type { Channel, DraftGeneration, MessageDraft, MessageLanguage } from "@/core";
import { knownContactTabPath } from "../contact-tab/contact-tabs";
import type { ContactTabSlug } from "../contact-tab/contact-tabs";
import type { FailedResult } from "../shared/failed-result";
import { sendFailureLogLine, sendFailureMessage } from "./send-failure";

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

export type GenerateDraftResult = { status: "ready"; draft: ShownDraft } | FailedResult;

/** "sent-not-saved": the Email went out, so it must not be offered for sending again. */
export type SendEmailResult = FailedResult | { status: "sent-not-saved"; message: string };

export type SavePastedProfileResult = { status: "saved" } | FailedResult;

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

export async function generateMessageDraft(
  contactId: number,
  generation: DraftGeneration = {},
): Promise<GenerateDraftResult> {
  return readyDraftOrFailure(() => sharedAppCore().generateMessageDraft(contactId, generation));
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

export async function markMessageSent(
  tab: ContactTabSlug,
  contactId: number,
  finalMessage: EditableDraft,
): Promise<FailedResult> {
  const tabPath = knownContactTabPath(tab);
  try {
    sharedAppCore().markSent(contactId, { subject: finalMessage.subject, body: finalMessage.body });
  } catch (error) {
    console.error("Saving the Sent Message failed", error);
    return { status: "failed", message: markSentFailedMessage };
  }
  revalidatePath("/", "layout");
  redirect(tabPath);
}

export async function sendEmail(
  tab: ContactTabSlug,
  contactId: number,
  finalMessage: EditableDraft,
): Promise<SendEmailResult> {
  const tabPath = knownContactTabPath(tab);
  try {
    await sharedAppCore().sendEmail(contactId, { subject: finalMessage.subject, body: finalMessage.body });
  } catch (error) {
    console.error(sendFailureLogLine(error));
    if (error instanceof EmailSentButNotRecordedError) {
      // The cause is a storage failure, which carries no credentials.
      console.error("Saving the sent Email failed", error.cause);
      return { status: "sent-not-saved", message: sendFailureMessage(error) };
    }
    return { status: "failed", message: sendFailureMessage(error) };
  }
  revalidatePath("/", "layout");
  redirect(tabPath);
}
