"use client";

import { useEffect, useEffectEvent, useState } from "react";
import type { AdSummary } from "@/core";
import { summarizeAd } from "./actions";

type SummaryState = { status: "waiting" | "writing" | "failed" } | { status: "ready"; summary: AdSummary };

// Arrowing through the list opens each ad on the way; only an ad that stays open this long gets an agent run.
const summarizeAfterMilliseconds = 800;

function SummaryList({
  label,
  items,
  whenEmpty,
  asTags = false,
}: {
  label: string;
  items: string[];
  whenEmpty: string | null;
  asTags?: boolean;
}) {
  if (items.length === 0 && whenEmpty === null) return null;
  return (
    <div className={asTags ? "ad-summary-group ad-summary-tags" : "ad-summary-group"}>
      <h3>{label}</h3>
      {items.length === 0 ? (
        <p className="ad-summary-empty">{whenEmpty}</p>
      ) : (
        <ul>
          {items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

function SummaryLists({ summary }: { summary: AdSummary }) {
  return (
    <>
      <SummaryList label="Tasks" items={summary.tasks} whenEmpty={null} />
      <SummaryList label="Tech" items={summary.techStack} whenEmpty="The ad names none." asTags />
      <SummaryList label="Languages" items={summary.languages} whenEmpty="The ad names none." />
    </>
  );
}

// The Ad Summary of an opened ad: shown at once when it was written before, otherwise written while the ad is open.
// Give each ad its own key, so a new ad starts over.
export function AdSummaryPanel({ jobAdId, storedSummary }: { jobAdId: number; storedSummary: AdSummary | null }) {
  const [state, setState] = useState<SummaryState>(
    storedSummary === null ? { status: "waiting" } : { status: "ready", summary: storedSummary },
  );

  async function writeSummary() {
    setState({ status: "writing" });
    const result = await summarizeAd(jobAdId);
    setState(result.status === "ready" ? result : { status: "failed" });
  }

  const writeSummaryOnOpen = useEffectEvent(() => void writeSummary());

  useEffect(() => {
    if (storedSummary !== null) return;
    const timer = setTimeout(writeSummaryOnOpen, summarizeAfterMilliseconds);
    return () => clearTimeout(timer);
  }, [storedSummary]);

  return (
    <section className="ad-summary" aria-label="Summary" aria-busy={state.status === "writing"}>
      {state.status === "ready" && <SummaryLists summary={state.summary} />}
      {(state.status === "waiting" || state.status === "writing") && (
        <p className="ad-summary-status" role="status">
          Summarizing the ad…
        </p>
      )}
      {state.status === "failed" && (
        <p className="ad-summary-status" role="alert">
          Could not summarize the ad. Try again later, or read the full text below.{" "}
          <button type="button" className="action-button" onClick={() => void writeSummary()}>
            Try again
          </button>
        </p>
      )}
    </section>
  );
}
