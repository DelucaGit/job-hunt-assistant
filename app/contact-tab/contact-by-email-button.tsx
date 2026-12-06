"use client";

import { useComposeEmail } from "../message-draft/email-compose";

export function ContactByEmailButton({ name }: { name: string }) {
  const composeEmail = useComposeEmail();
  return (
    <button
      type="button"
      className="action-button action-button-primary"
      aria-label={`Contact ${name} by Email`}
      onClick={composeEmail}
    >
      Contact
    </button>
  );
}
