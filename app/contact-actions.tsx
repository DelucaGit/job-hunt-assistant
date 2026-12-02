"use client";

import type { FormEvent } from "react";
import type { StatusChange } from "@/core";
import { changeContactStatus, eraseContact } from "./actions";
import type { ContactTabSlug } from "./contact-tab/contact-tabs";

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
  tab,
  contactId,
  name,
  statusChanges,
}: {
  tab: ContactTabSlug;
  contactId: number;
  name: string;
  statusChanges: StatusChange[];
}) {
  return (
    <div className="actions contact-actions">
      {statusChanges.map((change) => (
        <form key={change} action={changeContactStatus.bind(null, tab, contactId, change)}>
          <button type="submit" className="action-button">
            {buttonLabels[change]}
          </button>
        </form>
      ))}
      <form action={eraseContact.bind(null, tab, contactId)} onSubmit={(event) => confirmErase(event, name)}>
        <button type="submit" className="action-button action-button-danger">
          Erase everything about this person
        </button>
      </form>
    </div>
  );
}
