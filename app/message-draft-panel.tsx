"use client";

import { useState, useTransition } from "react";
import { DraftRewriteControls } from "./draft-rewrite-controls";
import { generateMessageDraft, markMessageSent, rewriteMessageDraft } from "./message-actions";
import type { DraftRewriteChoice, EditableDraft, GenerateDraftResult, ShownDraft } from "./message-actions";
import { PastedProfileBox } from "./pasted-profile-box";

function useCopyFeedback() {
  const [copied, setCopied] = useState<string | null>(null);

  async function copy(label: string, text: string) {
    await navigator.clipboard.writeText(text);
    setCopied(label);
  }

  return { copied, copy };
}

function DraftEditor({ draft, onChange }: { draft: ShownDraft; onChange: (draft: ShownDraft) => void }) {
  const { copied, copy } = useCopyFeedback();

  return (
    <div className="draft-editor">
      <label>
        Subject
        <input value={draft.subject} onChange={(event) => onChange({ ...draft, subject: event.target.value })} />
      </label>
      <label>
        Message
        <textarea rows={12} value={draft.body} onChange={(event) => onChange({ ...draft, body: event.target.value })} />
      </label>
      <div className="draft-buttons">
        <button type="button" className="action-button" onClick={() => copy("subject", draft.subject)}>
          {copied === "subject" ? "Subject copied" : "Copy subject"}
        </button>
        <button type="button" className="action-button" onClick={() => copy("message", draft.body)}>
          {copied === "message" ? "Message copied" : "Copy message"}
        </button>
      </div>
    </div>
  );
}

export function MessageDraftPanel({
  contactId,
  initialDraft,
  initialPastedProfile,
}: {
  contactId: number;
  initialDraft: ShownDraft | null;
  initialPastedProfile: string | null;
}) {
  const [draft, setDraft] = useState<ShownDraft | null>(initialDraft);
  const [failure, setFailure] = useState<string | null>(null);
  const [isGenerating, startGenerating] = useTransition();
  const [isSaving, startSaving] = useTransition();

  function writeDraft(write: () => Promise<GenerateDraftResult>) {
    setFailure(null);
    startGenerating(async () => {
      const result = await write();
      if (result.status === "ready") setDraft(result.draft);
      else setFailure(result.message);
    });
  }

  function generate() {
    writeDraft(() => generateMessageDraft(contactId));
  }

  function rewrite(currentDraft: ShownDraft, choice: DraftRewriteChoice) {
    writeDraft(() => rewriteMessageDraft(contactId, currentDraft, choice));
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
          {isGenerating ? "Writing…" : draft ? "Generate again" : "Generate message"}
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
      {draft && (
        <DraftRewriteControls
          draft={draft}
          disabled={isGenerating || isSaving}
          onRewrite={(choice) => rewrite(draft, choice)}
        />
      )}
      {draft && <DraftEditor draft={draft} onChange={setDraft} />}
      <PastedProfileBox
        contactId={contactId}
        initialText={initialPastedProfile}
        disabled={isGenerating || isSaving}
        onSaved={generate}
      />
    </div>
  );
}
