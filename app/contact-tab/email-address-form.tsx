"use client";

import { useState, useTransition } from "react";
import type { FormEvent } from "react";
import { saveContactEmail } from "../actions";

export function EmailAddressForm({ contactId }: { contactId: number }) {
  const [email, setEmail] = useState("");
  const [failure, setFailure] = useState<string | null>(null);
  const [isSaving, startSaving] = useTransition();

  function save(event: FormEvent) {
    event.preventDefault();
    setFailure(null);
    startSaving(async () => {
      const result = await saveContactEmail(contactId, email);
      if (result.status === "failed") setFailure(result.message);
    });
  }

  return (
    <form className="draft-instruction" onSubmit={save}>
      <input
        type="email"
        aria-label="Email address"
        placeholder="Found their email address? Add it here"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
      />
      <button type="submit" className="action-button" disabled={isSaving || email.trim() === ""}>
        {isSaving ? "Saving…" : "Save email"}
      </button>
      {failure && (
        <p role="alert" className="draft-failure">
          {failure}
        </p>
      )}
    </form>
  );
}
