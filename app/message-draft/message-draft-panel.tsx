"use client";

import { useRef, useState, useTransition } from "react";
import type { ReactNode } from "react";
import { connectionNoteMaximumLength, hasSubject } from "@/core";
import type { Channel } from "@/core";
import { DraftRewriteControls } from "./draft-rewrite-controls";
import { useEmailComposeTarget } from "./email-compose";
import { generateMessageDraft, markMessageSent, rewriteMessageDraft, sendEmail } from "./message-actions";
import type { DraftRewriteChoice, EditableDraft, GenerateDraftResult, ShownDraft } from "./message-actions";
import type { ContactTabSlug } from "../contact-tab/contact-tabs";
import { PastedProfileBox } from "./pasted-profile-box";
import { StableLabelButton } from "./stable-label-button";

function useCopyFeedback() {
  const [copied, setCopied] = useState<string | null>(null);

  async function copy(label: string, text: string) {
    await navigator.clipboard.writeText(text);
    setCopied(label);
  }

  return { copied, copy };
}

function LengthCounter({ channel, body }: { channel: Channel; body: string }) {
  if (channel !== "Connection Note") return null;
  const tooLong = body.length > connectionNoteMaximumLength;
  return (
    <p className={tooLong ? "draft-failure" : "meta"}>
      {body.length} / {connectionNoteMaximumLength} characters
    </p>
  );
}

function CopyButtons({ draft }: { draft: ShownDraft }) {
  const { copied, copy } = useCopyFeedback();
  return (
    <>
      {hasSubject(draft.channel) && (
        <button type="button" className="action-button" onClick={() => copy("subject", draft.subject)}>
          {copied === "subject" ? "Subject copied" : "Copy subject"}
        </button>
      )}
      <button type="button" className="action-button" onClick={() => copy("message", draft.body)}>
        {copied === "message" ? "Message copied" : "Copy message"}
      </button>
    </>
  );
}

function DraftEditor({
  draft,
  isWriting,
  onChange,
}: {
  draft: ShownDraft;
  isWriting: boolean;
  onChange: (draft: ShownDraft) => void;
}) {
  return (
    <div className="draft-editor" aria-busy={isWriting}>
      {hasSubject(draft.channel) && (
        <label>
          Subject
          <input
            value={draft.subject}
            readOnly={isWriting}
            onChange={(event) => onChange({ ...draft, subject: event.target.value })}
          />
        </label>
      )}
      <label>
        {draft.channel}
        <textarea
          className="draft-body"
          rows={14}
          value={draft.body}
          readOnly={isWriting}
          onChange={(event) => onChange({ ...draft, body: event.target.value })}
        />
      </label>
      <LengthCounter channel={draft.channel} body={draft.body} />
    </div>
  );
}

function EmptyDraft({ channel, isWriting }: { channel: Channel; isWriting: boolean }) {
  return (
    <p className="draft-body draft-empty" aria-busy={isWriting}>
      {isWriting ? `Writing your ${channel}…` : `Press Generate to write a ${channel}.`}
    </p>
  );
}

function sentMessageOf(draft: ShownDraft): EditableDraft {
  return { subject: hasSubject(draft.channel) ? draft.subject : "", body: draft.body };
}

function confirmSend(recipient: string, subject: string): boolean {
  return window.confirm(`Send this Email to ${recipient}?\n\nSubject: ${subject || "(no subject)"}`);
}

function EmailRecipient({ recipient }: { recipient: string }) {
  return <p className="meta">To: {recipient}</p>;
}

export function MessageDraftPanel({
  tab,
  contactId,
  channel,
  initialDraft,
  initialPastedProfile,
  emailRecipient,
  contextSections,
}: {
  tab: ContactTabSlug;
  contactId: number;
  channel: Channel;
  initialDraft: ShownDraft | null;
  initialPastedProfile: string | null;
  /** Where an Email to this Contact goes, when the app can send one (JobHuntCore.emailRecipientOf), otherwise null. */
  emailRecipient: string | null;
  contextSections: ReactNode;
}) {
  const [draft, setDraft] = useState<ShownDraft | null>(initialDraft);
  // The Channel Generate writes in: the drafting rule's, until the Contact action chooses Email.
  const [generateChannel, setGenerateChannel] = useState<Channel>(channel);
  const [failure, setFailure] = useState<string | null>(null);
  const [isGenerating, startGenerating] = useTransition();
  const [isSaving, startSaving] = useTransition();
  const [isSending, startSending] = useTransition();
  // Set once an Email went out but its Sent Message was not saved: it must not be sent a second time.
  const [emailWentOut, setEmailWentOut] = useState(false);
  const isBusy = isGenerating || isSaving || isSending;
  // Null whenever the Send button must not show: not an Email draft, not emailable, or already sent.
  const recipientIfSendable = draft?.channel === "Email" && !emailWentOut ? emailRecipient : null;

  function writeDraft(write: () => Promise<GenerateDraftResult>) {
    setFailure(null);
    startGenerating(async () => {
      const result = await write();
      if (result.status === "ready") setDraft(result.draft);
      else setFailure(result.message);
    });
  }

  function generate() {
    writeDraft(() => generateMessageDraft(contactId, generateChannel === channel ? {} : { channel: generateChannel }));
  }

  function rewrite(currentDraft: ShownDraft, choice: DraftRewriteChoice) {
    writeDraft(() => rewriteMessageDraft(contactId, currentDraft, choice));
  }

  const panelRef = useRef<HTMLElement>(null);
  useEmailComposeTarget({
    panel: panelRef,
    draft,
    isBusy,
    rewriteAsEmail: (draft) => rewrite(draft, { channel: "Email" }),
    chooseEmailForGenerate: () => setGenerateChannel("Email"),
  });

  function markSent(finalMessage: EditableDraft) {
    setFailure(null);
    startSaving(async () => {
      const result = await markMessageSent(tab, contactId, finalMessage);
      setFailure(result.message);
    });
  }

  function send(recipient: string, finalMessage: EditableDraft) {
    if (!confirmSend(recipient, finalMessage.subject)) return;
    setFailure(null);
    startSending(async () => {
      const result = await sendEmail(tab, contactId, finalMessage);
      if (result.status === "sent-not-saved") setEmailWentOut(true);
      setFailure(result.message);
    });
  }

  return (
    <>
      <section ref={panelRef} className="message-draft" aria-label="Message">
        <div className="message-toolbar">
          <StableLabelButton
            label={draft ? "Generate again" : `Generate ${generateChannel}`}
            busyLabel="Writing…"
            busy={isGenerating}
            onClick={generate}
            disabled={isBusy}
          />
          {draft && (
            <div className="message-send-actions">
              <CopyButtons draft={draft} />
              <StableLabelButton
                className={recipientIfSendable ? "action-button" : "action-button action-button-primary"}
                label="I've sent it"
                busyLabel="Saving…"
                busy={isSaving}
                onClick={() => markSent(sentMessageOf(draft))}
                disabled={isBusy}
              />
              {recipientIfSendable && (
                <StableLabelButton
                  className="action-button action-button-primary"
                  label="Send"
                  busyLabel="Sending…"
                  busy={isSending}
                  onClick={() => send(recipientIfSendable, sentMessageOf(draft))}
                  disabled={isBusy}
                />
              )}
            </div>
          )}
        </div>
        {failure && (
          <p role="alert" className="draft-failure">
            {failure}
          </p>
        )}
        {recipientIfSendable && <EmailRecipient recipient={recipientIfSendable} />}
        {draft ? (
          <DraftEditor draft={draft} isWriting={isGenerating || isSending} onChange={setDraft} />
        ) : (
          <EmptyDraft channel={generateChannel} isWriting={isGenerating} />
        )}
        {draft && (
          <DraftRewriteControls
            draft={draft}
            disabled={isBusy}
            onRewrite={(choice) => rewrite(draft, choice)}
          />
        )}
      </section>
      {contextSections}
      <PastedProfileBox
        contactId={contactId}
        initialText={initialPastedProfile}
        disabled={isBusy}
        onSaved={generate}
      />
    </>
  );
}
