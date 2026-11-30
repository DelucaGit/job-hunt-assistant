"use client";

import { useActionState } from "react";
import { runDailyNow } from "./actions";
import type { DailyRunState } from "./actions";

const initialState: DailyRunState = { status: "idle" };

export function RunNowButton() {
  const [state, runNow, isRunning] = useActionState(runDailyNow, initialState);

  return (
    <form action={runNow} className="run-now">
      <button type="submit" disabled={isRunning}>
        {isRunning ? "Searching…" : "Run now"}
      </button>
      {state.status !== "idle" && (
        <p role="status" className={`run-status run-status-${state.status}`}>
          {state.message}
        </p>
      )}
    </form>
  );
}
