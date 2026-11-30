"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { currentDailyRunState, runDailyNow, startDailyRunIfDue } from "./actions";
import type { DailyRunState } from "./actions";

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

export function RunNowButton() {
  const backgroundState = useBackgroundDailyRun();
  const [manualState, runNow, isRunningNow] = useActionState(runDailyNow, initialState);
  const isSearching = isRunningNow || backgroundState.status === "searching";
  const shownState = manualState.status === "idle" ? backgroundState : manualState;

  return (
    <form action={runNow} className="run-now">
      <button type="submit" disabled={isSearching}>
        {isSearching ? "Searching…" : "Run now"}
      </button>
      {!isSearching && (shownState.status === "finished" || shownState.status === "failed") && (
        <p role="status" className={`run-status run-status-${shownState.status}`}>
          {shownState.message}
        </p>
      )}
    </form>
  );
}
