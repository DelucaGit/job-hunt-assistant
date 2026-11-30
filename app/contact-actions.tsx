"use client";

import type { FormEvent } from "react";
import type { StatusChange } from "@/core";
import { changeContactStatus, eraseContact } from "./actions";

const buttonLabels: Record<StatusChange, string> = {
  Contacted: "Mark Contacted",
  Accepted: "Accepted",
  Replied: "Mark Replied",
  Dismissed: "Dismiss",
};

function confirmErase(event: FormEvent<HTMLFormElement>, name: string) {
  const confirmed = window.confirm(`Erase everything about ${name}? They will never be suggested again.`);
  if (!confirmed) event.preventDefault();
}

export function ContactActions({
  contactId,
  name,
  statusChanges,
}: {
  contactId: number;
  name: string;
  statusChanges: StatusChange[];
}) {
  return (
    <div className="actions contact-actions">
      {statusChanges.map((change) => (
        <form key={change} action={changeContactStatus.bind(null, contactId, change)}>
          <button type="submit" className="action-button">
            {buttonLabels[change]}
          </button>
        </form>
      ))}
      <form action={eraseContact.bind(null, contactId)} onSubmit={(event) => confirmErase(event, name)}>
        <button type="submit" className="action-button action-button-danger">
          Erase everything about this person
        </button>
      </form>
    </div>
  );
}
