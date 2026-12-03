"use client";

import Link from "next/link";
import { useActionState } from "react";
import type { AddingReading } from "@/core";
import { readJobAdPageAt } from "./actions";
import type { ReadPageState } from "./actions";
import { JobAdReviewForm } from "./job-ad-review-form";
import { landingLabel, landingPath } from "./landing";
import { submitWithoutReset } from "./submit-without-reset";

const initialState: ReadPageState = { status: "idle" };

function ReadingProblem({ reading }: { reading: Exclude<AddingReading, { outcome: "job-ad" }> }) {
  switch (reading.outcome) {
    case "unreachable":
      return <p className="save-status save-status-failed">Could not reach this page.</p>;
    case "no-job-ad":
      return <p className="save-status save-status-failed">No job ad found on this page.</p>;
    case "already-added":
      return (
        <p className="save-status add-job-ad-known">
          This Job Ad is already in the app.{" "}
          <Link href={landingPath(reading.landing)}>{landingLabel(reading.landing)}</Link>
        </p>
      );
  }
}

function ReadResult({ state }: { state: ReadPageState }) {
  if (state.status === "idle") return null;
  if (state.status === "failed") return <p className="save-status save-status-failed">{state.message}</p>;
  if (state.reading.outcome === "job-ad") return null;
  return <ReadingProblem reading={state.reading} />;
}

export function AddJobAdFlow() {
  const [state, readPage, isReading] = useActionState(readJobAdPageAt, initialState);
  const draft = state.status === "read" && state.reading.outcome === "job-ad" ? state.reading.draft : null;

  return (
    <>
      <form onSubmit={submitWithoutReset(readPage)} className="settings-form" aria-busy={isReading}>
        <label>
          Link to the job ad
          <input type="url" name="url" required placeholder="https://" autoComplete="url" />
        </label>
        <div className="form-actions">
          <button type="submit" disabled={isReading}>
            {isReading ? "Reading…" : "Read page"}
          </button>
          <div role="status" className="add-job-ad-read-status">
            {isReading ? (
              <p className="save-status add-job-ad-reading">Reading the page. This can take a minute.</p>
            ) : (
              <ReadResult state={state} />
            )}
          </div>
        </div>
      </form>
      {draft !== null && state.status === "read" && !isReading && <JobAdReviewForm key={state.url} draft={draft} />}
    </>
  );
}
