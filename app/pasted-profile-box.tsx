"use client";

import { useState, useTransition } from "react";
import { savePastedProfile } from "./message-actions";

export function PastedProfileBox({
  contactId,
  initialText,
  disabled,
  onSaved,
}: {
  contactId: number;
  initialText: string | null;
  disabled: boolean;
  onSaved: () => void;
}) {
  const [text, setText] = useState(initialText ?? "");
  const [failure, setFailure] = useState<string | null>(null);
  const [isSaving, startSaving] = useTransition();

  function saveAndRegenerate() {
    setFailure(null);
    startSaving(async () => {
      const result = await savePastedProfile(contactId, text);
      if (result.status === "saved") onSaved();
      else setFailure(result.message);
    });
  }

  return (
    <details className="pasted-profile" open={initialText !== null}>
      <summary>Pasted Profile{initialText !== null && " (saved)"}</summary>
      <textarea
        rows={6}
        aria-label="Pasted Profile"
        placeholder="Paste the text of their LinkedIn profile here"
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      <button type="button" className="action-button" onClick={saveAndRegenerate} disabled={disabled || isSaving}>
        {isSaving ? "Saving…" : "Save and regenerate"}
      </button>
      {failure && (
        <p role="alert" className="draft-failure">
          {failure}
        </p>
      )}
    </details>
  );
}
