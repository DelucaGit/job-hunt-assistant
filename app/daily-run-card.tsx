"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { currentDailyRunState, runDailyNow, startDailyRunIfDue } from "./actions";
import type { DailyRunState, FinishedDailyRunState } from "./actions";

const initialState: DailyRunState = { status: "idle" };
const pollIntervalMilliseconds = 3000;

function useBackgroundDailyRun(): DailyRunState {
  const router = useRouter();
  const [state, setState] = useState<DailyRunState>(initialState);

  useEffect(() => {
    startDailyRunIfDue().then(setState);
  }, []);

  useEffect(() => {
    if (state.status !== "searching") {
      return;
    }
    const timer = setInterval(async () => {
      const next = await currentDailyRunState();
      if (next.status !== "searching") {
        setState(next);
        router.refresh();
      }
    }, pollIntervalMilliseconds);
    return () => clearInterval(timer);
  }, [state.status, router]);

  return state;
}

function clockTime(isoMoment: string): string {
  return new Date(isoMoment).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

function countLabel(count: number, singular: string, plural: string): string {
  return `+${count} ${count === 1 ? singular : plural}`;
}

function runSummary(state: FinishedDailyRunState): string {
  return [
    countLabel(state.jobAdsFound, "Job Ad", "Job Ads"),
    countLabel(state.contactsAdded, "Contact", "Contacts"),
  ].join(", ");
}

function StatusDot({ tone }: { tone: "searching" | "finished" | "failed" | "idle" }) {
  return <span className={`daily-run-dot daily-run-dot-${tone}`} aria-hidden="true" />;
}

function DailyRunStatusText({ state }: { state: DailyRunState }) {
  switch (state.status) {
    case "searching":
      return (
        <p className="daily-run-headline">
          <StatusDot tone="searching" />
          Searching…
        </p>
      );
    case "finished":
      return (
        <>
          <p className="daily-run-headline">
            <StatusDot tone="finished" />
            Today&apos;s run · done {clockTime(state.finishedAt)}
          </p>
          <p className="daily-run-summary">{runSummary(state)}</p>
        </>
      );
    case "failed":
      return (
        <p className="daily-run-headline daily-run-headline-failed">
          <StatusDot tone="failed" />
          {state.message}
        </p>
      );
    case "idle":
      return (
        <p className="daily-run-headline">
          <StatusDot tone="idle" />
          Today&apos;s run
        </p>
      );
  }
}

function runButtonLabel(state: DailyRunState): string {
  return state.status === "failed" ? "Try again" : "Run now";
}

export function DailyRunCard() {
  const backgroundState = useBackgroundDailyRun();
  const [manualState, runNow, isRunningNow] = useActionState(runDailyNow, initialState);
  const isSearching = isRunningNow || backgroundState.status === "searching";
  const settledState = manualState.status === "idle" ? backgroundState : manualState;
  const shownState: DailyRunState = isSearching ? { status: "searching" } : settledState;
  const isQuiet = shownState.status === "finished" || shownState.status === "searching";

  return (
    <form action={runNow} className="daily-run-card">
      <div role="status" className="daily-run-status">
        <DailyRunStatusText state={shownState} />
      </div>
      <button
        type="submit"
        disabled={isSearching}
        className={isQuiet ? "daily-run-button daily-run-button-quiet" : "daily-run-button"}
      >
        {runButtonLabel(shownState)}
      </button>
    </form>
  );
}
