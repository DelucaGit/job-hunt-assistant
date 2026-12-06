import { readFileSync } from "node:fs";
import path from "node:path";
import { createJobHuntCore } from "@/core";
import type { AboutMe, JobHuntCore, MailSender, ProfileSeed, TargetProfile } from "@/core";
import { ClaudeAdSummarizer } from "@/adapters/claude/claude-ad-summarizer";
import { ClaudeAgent } from "@/adapters/claude/claude-agent";
import { GmailMailSender } from "@/adapters/gmail/gmail-mail-sender";
import { ClaudeCareerPageSource } from "@/adapters/claude/claude-career-page-source";
import { ClaudeMessageWriter } from "@/adapters/claude/claude-message-writer";
import { SystemClock } from "@/adapters/clock/system-clock";
import { ManualJobAdSource } from "@/adapters/manual/manual-job-ad-source";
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

function readSeedTargetProfile(): TargetProfile {
  const seedPath = path.join(process.cwd(), "seed", "target-profile.json");
  return JSON.parse(readFileSync(seedPath, "utf8")) as TargetProfile;
}

function readSeedAboutMe(): AboutMe {
  const seedPath = path.join(process.cwd(), "ABOUT-ME.md");
  return { text: readFileSync(seedPath, "utf8"), ownMessages: [] };
}

function readProfileSeed(): ProfileSeed {
  return { targetProfile: readSeedTargetProfile(), aboutMe: readSeedAboutMe() };
}

/** Email sending is set up only when both the Gmail address and the app password are in the environment. */
function gmailMailSender(): MailSender | undefined {
  const address = process.env.GMAIL_ADDRESS?.trim();
  // Google shows app passwords in groups of four separated by spaces; they are not part of the password.
  const appPassword = process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, "");
  if (!address || !appPassword) return undefined;
  const fromName = process.env.GMAIL_FROM_NAME?.trim() || null;
  return new GmailMailSender({ address, appPassword, fromName });
}

export function openAppCore(): AppCore {
  const database = openDatabase(databasePath());
  const core = createJobHuntCore({
    jobAdSources: [new PlatsbankenJobAdSource(), new ClaudeCareerPageSource(), new ManualJobAdSource()],
    agent: new ClaudeAgent(),
    messageWriter: new ClaudeMessageWriter(),
    adSummarizer: new ClaudeAdSummarizer(),
    mailSender: gmailMailSender(),
    clock: new SystemClock(),
    storage: createSqliteStorage(database),
    seed: readProfileSeed(),
  });
  return { core, close: () => database.close() };
}
