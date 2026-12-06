"use client";

import { useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import type { ContactStatus } from "@/core";
import { chosenStatusFilter, statusFilterParam } from "./contact-tabs";
import { KeyboardNavigableList } from "../shared/keyboard-navigable-list";

export type StatusRow = { contactId: number; status: ContactStatus; row: ReactNode };

export function StatusFilteredContactList({
  tabPath,
  statusFilters,
  rows,
}: {
  tabPath: string;
  statusFilters: ContactStatus[];
  rows: StatusRow[];
}) {
  const chosenStatus = chosenStatusFilter(statusFilters, useSearchParams().get(statusFilterParam));
  const shownRows = chosenStatus === null ? rows : rows.filter((row) => row.status === chosenStatus);
  const isFilteredEmpty = chosenStatus !== null && shownRows.length === 0 && rows.length > 0;

  return (
    <>
      <KeyboardNavigableList tabPath={tabPath}>
        {shownRows.map(({ contactId, row }) => (
          <li key={contactId}>{row}</li>
        ))}
      </KeyboardNavigableList>
      {isFilteredEmpty && <p className="contact-list-empty">No {chosenStatus} Contacts.</p>}
    </>
  );
}
