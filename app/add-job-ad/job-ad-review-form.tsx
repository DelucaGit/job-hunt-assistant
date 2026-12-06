"use client";

import { useActionState, useState } from "react";
import type { JobAdDraft } from "@/core";
import { dateOfMoment } from "../shared/date-of-moment";
import { saveAddedJobAd } from "./actions";
import type { RequiredJobAdField, SaveJobAdState } from "./actions";
import { submitWithoutReset } from "./submit-without-reset";

type ContactPerson = JobAdDraft["contactPersons"][number];

type ContactPersonRow = { key: number; person: ContactPerson };

const initialState: SaveJobAdState = { status: "idle" };

const emptyContactPerson: ContactPerson = { name: "", title: null, email: null, phone: null };

function dateInputValue(moment: string | null): string {
  return moment === null ? "" : dateOfMoment(moment);
}

function rowsOf(persons: ContactPerson[]): ContactPersonRow[] {
  return persons.map((person, index) => ({ key: index, person }));
}

function nextKeyAfter(rows: ContactPersonRow[]): number {
  return rows.reduce((highest, row) => Math.max(highest, row.key), -1) + 1;
}

function fieldErrorId(field: RequiredJobAdField): string {
  return `${field}-error`;
}

function RequiredTextField({
  name,
  label,
  defaultValue,
  state,
}: {
  name: RequiredJobAdField;
  label: string;
  defaultValue: string;
  state: SaveJobAdState;
}) {
  const error = state.status === "invalid" && state.field === name ? state.message : null;
  return (
    <label>
      {label}
      <input
        type="text"
        name={name}
        required
        defaultValue={defaultValue}
        aria-invalid={error !== null}
        aria-describedby={error === null ? undefined : fieldErrorId(name)}
      />
      {error !== null && (
        <span id={fieldErrorId(name)} role="alert" className="field-error">
          {error}
        </span>
      )}
    </label>
  );
}

function ContactPersonFields({
  row,
  number,
  onRemove,
}: {
  row: ContactPersonRow;
  number: number;
  onRemove: () => void;
}) {
  const heading = `Contact person ${number}`;
  const headingId = `contact-person-${row.key}`;
  return (
    <div role="group" aria-labelledby={headingId} className="contact-person-fields">
      <div className="contact-person-heading">
        <h3 id={headingId}>{heading}</h3>
        <button type="button" className="action-button action-button-danger" onClick={onRemove}>
          Remove <span className="visually-hidden">{heading}</span>
        </button>
      </div>
      <div className="contact-person-grid">
        <label>
          Name
          <input type="text" name="contactName" defaultValue={row.person.name} autoComplete="off" />
        </label>
        <label>
          Title
          <input type="text" name="contactTitle" defaultValue={row.person.title ?? ""} autoComplete="off" />
        </label>
        <label>
          Email
          <input type="email" name="contactEmail" defaultValue={row.person.email ?? ""} autoComplete="off" />
        </label>
        <label>
          Phone
          <input type="tel" name="contactPhone" defaultValue={row.person.phone ?? ""} autoComplete="off" />
        </label>
      </div>
    </div>
  );
}

function ContactPersonsFieldset({ initialPersons }: { initialPersons: ContactPerson[] }) {
  const [rows, setRows] = useState(() => rowsOf(initialPersons));

  function addRow() {
    setRows((current) => [...current, { key: nextKeyAfter(current), person: emptyContactPerson }]);
  }

  function removeRow(key: number) {
    setRows((current) => current.filter((row) => row.key !== key));
  }

  return (
    <fieldset>
      <legend>Contact persons</legend>
      {rows.length === 0 && (
        <p className="contact-persons-empty">
          The ad names nobody. After saving, the agent searches for a contact in the background.
        </p>
      )}
      {rows.map((row, index) => (
        <ContactPersonFields key={row.key} row={row} number={index + 1} onRemove={() => removeRow(row.key)} />
      ))}
      <div>
        <button type="button" className="action-button" onClick={addRow}>
          Add contact person
        </button>
      </div>
    </fieldset>
  );
}

function SaveFailure({ state }: { state: SaveJobAdState }) {
  if (state.status !== "failed") return null;
  return <p className="save-status save-status-failed">{state.message}</p>;
}

export function JobAdReviewForm({ draft }: { draft: JobAdDraft }) {
  const [state, save, isSaving] = useActionState(saveAddedJobAd, initialState);

  return (
    <form
      onSubmit={submitWithoutReset(save)}
      className="settings-form add-job-ad-review"
      aria-labelledby="review-heading"
    >
      <div className="add-job-ad-review-intro">
        <h2 id="review-heading">Check the Job Ad</h2>
        <p className="meta">
          Correct anything the agent got wrong. Only title and employer are required. Read from{" "}
          <a href={draft.adUrl} target="_blank" rel="noreferrer">
            {draft.adUrl}
          </a>
          .
        </p>
      </div>
      <input type="hidden" name="adUrl" value={draft.adUrl} />

      <fieldset>
        <legend>Job Ad</legend>
        <RequiredTextField name="title" label="Title" defaultValue={draft.title} state={state} />
        <RequiredTextField name="employerName" label="Employer" defaultValue={draft.employerName} state={state} />
        <label>
          Location
          <input type="text" name="location" defaultValue={draft.location ?? ""} />
        </label>
        <label className="checkbox">
          <input type="checkbox" name="remote" defaultChecked={draft.remote} />
          Remote
        </label>
        <label className="checkbox">
          <input type="checkbox" name="requiresExperience" defaultChecked={draft.requiresExperience === true} />
          Requires earlier work experience
        </label>
        <label>
          Apply link
          <input type="url" name="applyUrl" defaultValue={draft.applyUrl} placeholder="https://" />
        </label>
        <div className="add-job-ad-dates">
          <label>
            Published
            <input type="date" name="publishedAt" defaultValue={dateInputValue(draft.publishedAt)} />
          </label>
          <label>
            Closes
            <input type="date" name="closesAt" defaultValue={dateInputValue(draft.closesAt)} />
          </label>
        </div>
        <label>
          Description
          <textarea name="description" rows={12} defaultValue={draft.description ?? ""} />
        </label>
      </fieldset>

      <ContactPersonsFieldset initialPersons={draft.contactPersons} />

      <div className="form-actions">
        <button type="submit" disabled={isSaving}>
          {isSaving ? "Saving…" : "Save"}
        </button>
        <div role="status">
          <SaveFailure state={state} />
        </div>
      </div>
    </form>
  );
}
