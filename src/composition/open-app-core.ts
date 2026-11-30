import { readFileSync } from "node:fs";
import path from "node:path";
import { createJobHuntCore } from "@/core";
import type { JobHuntCore, ProfileSeed, TargetProfile } from "@/core";
import { SystemClock } from "@/adapters/clock/system-clock";
import { PlatsbankenJobAdSource } from "@/adapters/platsbanken/platsbanken-job-ad-source";
import { openDatabase } from "@/adapters/sqlite/database";
import { createSqliteStorage } from "@/adapters/sqlite/sqlite-storage";

export type AppCore = {
  core: JobHuntCore;
  close(): void;
};

function databasePath(): string {
  return process.env.JOB_HUNT_DB ?? path.join(process.cwd(), "data", "job-hunt.db");
}

function readProjectFile(...segments: string[]): string {
  return readFileSync(path.join(process.cwd(), ...segments), "utf8");
}

function readProfileSeed(): ProfileSeed {
  return {
    targetProfile: JSON.parse(readProjectFile("seed", "target-profile.json")) as TargetProfile,
    aboutMe: { text: readProjectFile("ABOUT-ME.md"), ownMessages: [] },
  };
}

export function openAppCore(): AppCore {
  const database = openDatabase(databasePath());
  const core = createJobHuntCore({
    jobAdSources: [new PlatsbankenJobAdSource()],
    clock: new SystemClock(),
    storage: createSqliteStorage(database),
    seed: readProfileSeed(),
  });
  return { core, close: () => database.close() };
}
