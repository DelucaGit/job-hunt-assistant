export type DailyRunResult = {
  jobAdsFound: number;
  contactsAdded: number;
};

export type ScheduledDailyRunOutcome = ({ ran: true } & DailyRunResult) | { ran: false };

export type DailyRunRecord =
  | { runDate: string; state: "running"; startedAt: string }
  | ({ runDate: string; state: "finished"; startedAt: string; finishedAt: string } & DailyRunResult)
  | { runDate: string; state: "failed"; startedAt: string; finishedAt: string };

export type DailyRunStatus =
  | { state: "not-run-today" }
  | { state: "running"; startedAt: string }
  | ({ state: "finished"; finishedAt: string } & DailyRunResult)
  | { state: "failed" };

export type DailyRunEnding =
  | ({ state: "finished"; finishedAt: string } & DailyRunResult)
  | { state: "failed"; finishedAt: string };

const longestDailyRunMilliseconds = 60 * 60 * 1000;

export function localRunDate(moment: Date): string {
  const year = moment.getFullYear();
  const month = String(moment.getMonth() + 1).padStart(2, "0");
  const day = String(moment.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function hasOutlivedLongestRun(record: DailyRunRecord, now: Date): boolean {
  return now.getTime() - new Date(record.startedAt).getTime() > longestDailyRunMilliseconds;
}

export function dailyRunStatusOf(record: DailyRunRecord | null, now: Date): DailyRunStatus {
  if (record === null) {
    return { state: "not-run-today" };
  }
  if (record.state === "running") {
    return hasOutlivedLongestRun(record, now) ? { state: "failed" } : { state: "running", startedAt: record.startedAt };
  }
  if (record.state === "failed") {
    return { state: "failed" };
  }
  return {
    state: "finished",
    finishedAt: record.finishedAt,
    jobAdsFound: record.jobAdsFound,
    contactsAdded: record.contactsAdded,
  };
}
