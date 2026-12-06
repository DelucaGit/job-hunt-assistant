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
  `CREATE TABLE contacts (
     id INTEGER PRIMARY KEY,
     identity_key TEXT NOT NULL UNIQUE,
     name TEXT NOT NULL,
     title TEXT,
     email TEXT,
     phone TEXT,
     status TEXT NOT NULL DEFAULT 'New',
     found_at TEXT NOT NULL
   );
   CREATE TABLE contact_job_ads (
     contact_id INTEGER NOT NULL REFERENCES contacts (id) ON DELETE CASCADE,
     job_ad_id INTEGER NOT NULL REFERENCES job_ads (id) ON DELETE CASCADE,
     PRIMARY KEY (contact_id, job_ad_id)
   );
   CREATE INDEX contact_job_ads_by_job_ad ON contact_job_ads (job_ad_id);`,
  `CREATE TABLE profile_documents (
     name TEXT PRIMARY KEY,
     content TEXT NOT NULL
   );`,
  `CREATE TABLE daily_runs (
     run_date TEXT PRIMARY KEY,
     state TEXT NOT NULL CHECK (state IN ('running', 'finished', 'failed')),
     started_at TEXT NOT NULL,
     finished_at TEXT,
     job_ads_found INTEGER
   );`,
  `CREATE TABLE suppression_markers (
     marker TEXT PRIMARY KEY
   );`,
  `ALTER TABLE job_ads ADD COLUMN employer_organization_number TEXT;
   ALTER TABLE job_ads ADD COLUMN remote INTEGER NOT NULL DEFAULT 0;
   ALTER TABLE job_ads ADD COLUMN requires_experience INTEGER;
   ALTER TABLE job_ads ADD COLUMN contact_searched_at TEXT;
   ALTER TABLE contacts ADD COLUMN linkedin_url TEXT;
   CREATE TABLE contact_research (
     id INTEGER PRIMARY KEY,
     contact_id INTEGER NOT NULL REFERENCES contacts (id) ON DELETE CASCADE,
     fact TEXT NOT NULL,
     source_url TEXT NOT NULL
   );
   CREATE INDEX contact_research_by_contact ON contact_research (contact_id);`,
  `ALTER TABLE job_ads ADD COLUMN description TEXT;
   CREATE TABLE message_drafts (
     contact_id INTEGER PRIMARY KEY REFERENCES contacts (id) ON DELETE CASCADE,
     channel TEXT NOT NULL,
     language TEXT NOT NULL,
     subject TEXT NOT NULL,
     body TEXT NOT NULL,
     generated_at TEXT NOT NULL
   );
   CREATE TABLE sent_messages (
     id INTEGER PRIMARY KEY,
     contact_id INTEGER NOT NULL REFERENCES contacts (id) ON DELETE CASCADE,
     channel TEXT NOT NULL,
     language TEXT NOT NULL,
     subject TEXT NOT NULL,
     body TEXT NOT NULL,
     draft_body TEXT NOT NULL,
     sent_at TEXT NOT NULL
   );
   CREATE INDEX sent_messages_by_contact ON sent_messages (contact_id, sent_at);`,
  `CREATE TABLE companies (
     id INTEGER PRIMARY KEY,
     company_key TEXT NOT NULL UNIQUE,
     name TEXT NOT NULL,
     location TEXT,
     remote INTEGER NOT NULL DEFAULT 0,
     origin TEXT NOT NULL CHECK (origin IN ('seed', 'job-ad', 'user')),
     standing TEXT NOT NULL CHECK (standing IN ('target', 'removed', 'blocked')),
     cold_contacts_searched_at TEXT
   );
   ALTER TABLE contacts ADD COLUMN company_name TEXT NOT NULL DEFAULT '';
   UPDATE contacts SET company_name = coalesce(
     (SELECT job_ads.employer_name FROM job_ads
      JOIN contact_job_ads ON contact_job_ads.job_ad_id = job_ads.id
      WHERE contact_job_ads.contact_id = contacts.id
      ORDER BY job_ads.id LIMIT 1),
     ''
   );`,
  `CREATE TABLE pasted_profiles (
     contact_id INTEGER PRIMARY KEY REFERENCES contacts (id) ON DELETE CASCADE,
     text TEXT NOT NULL,
     pasted_at TEXT NOT NULL
   );
   CREATE INDEX sent_messages_by_sent_at ON sent_messages (sent_at);`,
  `ALTER TABLE contacts ADD COLUMN status_changed_at TEXT;
   ALTER TABLE contacts ADD COLUMN accepted_at TEXT;
   ALTER TABLE contacts ADD COLUMN follow_up_reason TEXT;
   UPDATE contacts SET status_changed_at = coalesce(
     (SELECT max(sent_at) FROM sent_messages WHERE sent_messages.contact_id = contacts.id),
     found_at
   );`,
  `ALTER TABLE contacts ADD COLUMN last_activity_at TEXT;
   UPDATE contacts SET last_activity_at = max(
     found_at,
     coalesce((SELECT max(sent_at) FROM sent_messages WHERE sent_messages.contact_id = contacts.id), found_at),
     coalesce((SELECT generated_at FROM message_drafts WHERE message_drafts.contact_id = contacts.id), found_at),
     coalesce((SELECT pasted_at FROM pasted_profiles WHERE pasted_profiles.contact_id = contacts.id), found_at)
   );
   CREATE INDEX contacts_by_status_and_last_activity ON contacts (status, last_activity_at);`,
  `ALTER TABLE job_ads ADD COLUMN closes_at TEXT;
   ALTER TABLE job_ads ADD COLUMN closed_at TEXT;
   ALTER TABLE job_ads ADD COLUMN merged_into INTEGER REFERENCES job_ads (id);
   ALTER TABLE job_ads ADD COLUMN names_contact_person INTEGER NOT NULL DEFAULT 0;
   ALTER TABLE companies ADD COLUMN career_page_read_at TEXT;`,
  `UPDATE contacts SET follow_up_reason = CASE
     WHEN accepted_at IS NULL AND (
       SELECT channel FROM sent_messages WHERE sent_messages.contact_id = contacts.id
       ORDER BY sent_at DESC, id DESC LIMIT 1
     ) = 'Connection Note' THEN 'Connection request not accepted'
     ELSE 'No reply'
   END
   WHERE status = 'Follow Up';`,
  `CREATE INDEX contacts_by_status_and_status_change ON contacts (status, status_changed_at);`,
  `ALTER TABLE daily_runs ADD COLUMN contacts_added INTEGER;`,
  `ALTER TABLE job_ads ADD COLUMN seen_at TEXT;
   UPDATE job_ads SET seen_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now');`,
  `ALTER TABLE contacts ADD COLUMN seen_at TEXT;
   UPDATE contacts SET seen_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now');`,
  `ALTER TABLE sent_messages ADD COLUMN message_id TEXT;`,
  `CREATE TABLE ad_summaries (
     job_ad_id INTEGER PRIMARY KEY REFERENCES job_ads (id) ON DELETE CASCADE,
     summary TEXT NOT NULL,
     summarized_text TEXT NOT NULL,
     summarized_at TEXT NOT NULL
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
