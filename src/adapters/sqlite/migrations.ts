import type { DatabaseSync } from "node:sqlite";
import { inTransaction } from "./transaction";

const migrations: string[] = [
  `CREATE TABLE job_ads (
     id INTEGER PRIMARY KEY,
     source TEXT NOT NULL,
     source_id TEXT NOT NULL,
     title TEXT NOT NULL,
     employer_name TEXT NOT NULL,
     location TEXT,
     ad_url TEXT NOT NULL,
     apply_url TEXT NOT NULL,
     published_at TEXT NOT NULL,
     first_seen_at TEXT NOT NULL,
     last_seen_at TEXT NOT NULL,
     UNIQUE (source, source_id)
   );`,
  `CREATE TABLE daily_runs (
     run_date TEXT PRIMARY KEY,
     state TEXT NOT NULL CHECK (state IN ('running', 'finished', 'failed')),
     started_at TEXT NOT NULL,
     finished_at TEXT,
     job_ads_found INTEGER
   );`,
];

export function migrate(database: DatabaseSync): void {
  const { user_version: currentVersion } = database.prepare("PRAGMA user_version").get() as {
    user_version: number;
  };
  migrations.slice(currentVersion).forEach((sql, index) => {
    inTransaction(database, () => {
      database.exec(sql);
      database.exec(`PRAGMA user_version = ${currentVersion + index + 1}`);
    });
  });
}
