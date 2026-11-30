"use client";

import { useState, useTransition } from "react";
import { connectionNoteMaximumLength, hasSubject } from "@/core/message-draft";
import type { Channel } from "@/core/message-draft";
import { generateMessageDraft, markMessageSent } from "./message-actions";
import type { EditableDraft } from "./message-actions";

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

function DraftEditor({
  channel,
  draft,
  onChange,
}: {
  channel: Channel;
  draft: EditableDraft;
  onChange: (draft: EditableDraft) => void;
}) {
  const { copied, copy } = useCopyFeedback();
  const withSubject = hasSubject(channel);

  return (
    <div className="draft-editor">
      {withSubject && (
        <label>
          Subject
          <input value={draft.subject} onChange={(event) => onChange({ ...draft, subject: event.target.value })} />
        </label>
      )}
      <label>
        {channel}
        <textarea rows={12} value={draft.body} onChange={(event) => onChange({ ...draft, body: event.target.value })} />
      </label>
      <LengthCounter channel={channel} body={draft.body} />
      <div className="draft-buttons">
        {withSubject && (
          <button type="button" className="action-button" onClick={() => copy("subject", draft.subject)}>
            {copied === "subject" ? "Subject copied" : "Copy subject"}
          </button>
        )}
        <button type="button" className="action-button" onClick={() => copy("message", draft.body)}>
          {copied === "message" ? "Message copied" : "Copy message"}
        </button>
      </div>
    </div>
  );
}

export function MessageDraftPanel({
  contactId,
  channel,
  initialDraft,
}: {
  contactId: number;
  channel: Channel;
  initialDraft: EditableDraft | null;
}) {
  const [draft, setDraft] = useState<EditableDraft | null>(initialDraft);
  const [failure, setFailure] = useState<string | null>(null);
  const [isGenerating, startGenerating] = useTransition();
  const [isSaving, startSaving] = useTransition();

  function generate() {
    setFailure(null);
    startGenerating(async () => {
      const result = await generateMessageDraft(contactId);
      if (result.status === "ready") setDraft(result.draft);
      else setFailure(result.message);
    });
  }

  function markSent(finalMessage: EditableDraft) {
    setFailure(null);
    startSaving(async () => {
      const result = await markMessageSent(contactId, finalMessage);
      if (result.status === "failed") setFailure(result.message);
    });
  }

  return (
    <div className="message-draft">
      <div className="draft-buttons">
        <button type="button" className="action-button" onClick={generate} disabled={isGenerating}>
          {isGenerating ? "Writing…" : draft ? "Generate again" : `Generate ${channel}`}
        </button>
        {draft && (
          <button
            type="button"
            className="action-button action-button-primary"
            onClick={() => markSent(draft)}
            disabled={isSaving || isGenerating}
          >
            {isSaving ? "Saving…" : "I've sent it"}
          </button>
        )}
      </div>
      {failure && (
        <p role="alert" className="draft-failure">
          {failure}
        </p>
      )}
      {draft && <DraftEditor channel={channel} draft={draft} onChange={setDraft} />}
    </div>
  );
}
