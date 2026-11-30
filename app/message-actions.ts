"use server";

import { revalidatePath } from "next/cache";
import { sharedAppCore } from "@/composition/shared-app-core";

export type EditableDraft = {
  subject: string;
  body: string;
};

export type GenerateDraftResult = { status: "ready"; draft: EditableDraft } | { status: "failed"; message: string };

export type MarkSentResult = { status: "sent" } | { status: "failed"; message: string };

const draftFailedMessage = "Could not write a Message Draft right now. Try again later.";
const markSentFailedMessage = "Could not save the Sent Message. Try again.";

export async function generateMessageDraft(contactId: number): Promise<GenerateDraftResult> {
  try {
    const { subject, body } = await sharedAppCore().generateMessageDraft(contactId);
    return { status: "ready", draft: { subject, body } };
  } catch (error) {
    console.error("Message Draft failed", error);
    return { status: "failed", message: draftFailedMessage };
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
