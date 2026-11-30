import type { DatabaseSync } from "node:sqlite";
import type { DailyRunEnding, DailyRunRecord, FoundJobAd, JobAdSourceName, OrphanAd, Storage } from "@/core";

type JobAdRow = {
  id: number;
  source: JobAdSourceName;
  source_id: string;
  title: string;
  employer_name: string;
  location: string | null;
  ad_url: string;
  apply_url: string;
  published_at: string;
  first_seen_at: string;
  last_seen_at: string;
};

function toJobAd(row: JobAdRow): OrphanAd {
  return {
    id: row.id,
    source: row.source,
    sourceId: row.source_id,
    title: row.title,
    employerName: row.employer_name,
    location: row.location,
    adUrl: row.ad_url,
    applyUrl: row.apply_url,
    publishedAt: row.published_at,
    firstSeenAt: row.first_seen_at,
    lastSeenAt: row.last_seen_at,
  };
}

type DailyRunRow = {
  run_date: string;
  state: DailyRunRecord["state"];
  started_at: string;
  finished_at: string | null;
  job_ads_found: number | null;
};

function toDailyRunRecord(row: DailyRunRow): DailyRunRecord {
  const runDate = row.run_date;
  const startedAt = row.started_at;
  if (row.state === "running") {
    return { runDate, state: "running", startedAt };
  }
  const finishedAt = row.finished_at ?? startedAt;
  if (row.state === "failed") {
    return { runDate, state: "failed", startedAt, finishedAt };
  }
  return { runDate, state: "finished", startedAt, finishedAt, jobAdsFound: row.job_ads_found ?? 0 };
}

export function createSqliteStorage(database: DatabaseSync): Storage {
  const upsertJobAd = database.prepare(`
    INSERT INTO job_ads (source, source_id, title, employer_name, location, ad_url, apply_url, published_at, first_seen_at, last_seen_at)
    VALUES (:source, :sourceId, :title, :employerName, :location, :adUrl, :applyUrl, :publishedAt, :seenAt, :seenAt)
    ON CONFLICT (source, source_id) DO UPDATE SET
      title = excluded.title,
      employer_name = excluded.employer_name,
      location = excluded.location,
      ad_url = excluded.ad_url,
      apply_url = excluded.apply_url,
      published_at = excluded.published_at,
      last_seen_at = excluded.last_seen_at
  `);
  const selectOrphanAds = database.prepare("SELECT * FROM job_ads ORDER BY published_at DESC, id DESC");
  const selectDailyRun = database.prepare("SELECT * FROM daily_runs WHERE run_date = ?");
  const insertDailyRunUnlessPresent = database.prepare(
    "INSERT INTO daily_runs (run_date, state, started_at) VALUES (?, 'running', ?) ON CONFLICT (run_date) DO NOTHING",
  );
  const upsertRunningDailyRun = database.prepare(`
    INSERT INTO daily_runs (run_date, state, started_at) VALUES (?, 'running', ?)
    ON CONFLICT (run_date) DO UPDATE SET
      state = 'running',
      started_at = excluded.started_at,
      finished_at = NULL,
      job_ads_found = NULL
  `);
  const updateDailyRunEnding = database.prepare(
    "UPDATE daily_runs SET state = :state, finished_at = :finishedAt, job_ads_found = :jobAdsFound WHERE run_date = :runDate",
  );

  return {
    saveFoundJobAd(jobAd: FoundJobAd, seenAt: string) {
      upsertJobAd.run({ ...jobAd, seenAt });
    },

    listOrphanAds() {
      return (selectOrphanAds.all() as JobAdRow[]).map(toJobAd);
    },

    findDailyRun(runDate: string) {
      const row = selectDailyRun.get(runDate) as DailyRunRow | undefined;
      return row ? toDailyRunRecord(row) : null;
    },

    claimDailyRun(runDate: string, startedAt: string) {
      return insertDailyRunUnlessPresent.run(runDate, startedAt).changes > 0;
    },

    restartDailyRun(runDate: string, startedAt: string) {
      upsertRunningDailyRun.run(runDate, startedAt);
    },

    endDailyRun(runDate: string, ending: DailyRunEnding) {
      updateDailyRunEnding.run({
        runDate,
        state: ending.state,
        finishedAt: ending.finishedAt,
        jobAdsFound: ending.state === "finished" ? ending.jobAdsFound : null,
      });
    },
  };
}
