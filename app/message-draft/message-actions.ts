"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { sharedAppCore } from "@/composition/shared-app-core";
import type { Channel, MessageDraft, MessageLanguage } from "@/core";
import { knownContactTabPath } from "../contact-tab/contact-tabs";
import type { ContactTabSlug } from "../contact-tab/contact-tabs";
import type { FailedResult } from "../shared/failed-result";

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

export type SavePastedProfileResult = { status: "saved" } | FailedResult;

const draftFailedMessage = "Could not write a Message Draft right now. Try again later.";
const markSentFailedMessage = "Could not save the Sent Message. Try again.";
const pastedProfileFailedMessage = "Could not save the Pasted Profile. Try again.";
const sendEmailFailedMessage = "The Email was not sent. Try again.";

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

/**
 * Logs only the SMTP error code and response code: the full error object from the mail
 * transport can carry the login exchange, and the app password must never reach a log.
 */
function sendFailureSummary(error: unknown): string {
  if (!(error instanceof Error)) return "unknown error";
  const { code, responseCode } = error as Error & { code?: unknown; responseCode?: unknown };
  return `${error.name} code=${String(code ?? "none")} responseCode=${String(responseCode ?? "none")}`;
}

export async function sendEmail(
  tab: ContactTabSlug,
  contactId: number,
  finalMessage: EditableDraft,
): Promise<FailedResult> {
  const tabPath = knownContactTabPath(tab);
  try {
    await sharedAppCore().sendEmail(contactId, { subject: finalMessage.subject, body: finalMessage.body });
  } catch (error) {
    console.error("Sending the Email failed:", sendFailureSummary(error));
    return { status: "failed", message: sendEmailFailedMessage };
  }
  revalidatePath("/", "layout");
  redirect(tabPath);
}
