import type { DatabaseSync } from "node:sqlite";
import type {
  AboutMe,
  AdContact,
  ContactStatus,
  DailyRunEnding,
  DailyRunRecord,
  FoundJobAd,
  HistoryContact,
  IdentifiedContactPerson,
  JobAd,
  JobAdSourceName,
  MessageDraft,
  SentMessage,
  Storage,
  TargetProfile,
} from "@/core";
import { inTransaction } from "./transaction";

type ProfileDocumentName = "target-profile" | "about-me";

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
  description: string | null;
  first_seen_at: string;
  last_seen_at: string;
};

type ContactRow = {
  id: number;
  name: string;
  title: string | null;
  email: string | null;
  phone: string | null;
  status: ContactStatus;
  found_at: string;
};

type LinkedJobAdRow = JobAdRow & { contact_id: number };

function toJobAd(row: JobAdRow): JobAd {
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
    description: row.description,
    firstSeenAt: row.first_seen_at,
    lastSeenAt: row.last_seen_at,
  };
}

type MessageDraftRow = {
  contact_id: number;
  channel: MessageDraft["channel"];
  language: MessageDraft["language"];
  subject: string;
  body: string;
  generated_at: string;
};

function toMessageDraft(row: MessageDraftRow): MessageDraft {
  return {
    contactId: row.contact_id,
    channel: row.channel,
    language: row.language,
    subject: row.subject,
    body: row.body,
    generatedAt: row.generated_at,
  };
}

type SentMessageRow = {
  id: number;
  contact_id: number;
  channel: SentMessage["channel"];
  language: SentMessage["language"];
  subject: string;
  body: string;
  draft_body: string;
  sent_at: string;
};

function toSentMessage(row: SentMessageRow): SentMessage {
  return {
    id: row.id,
    contactId: row.contact_id,
    channel: row.channel,
    language: row.language,
    subject: row.subject,
    body: row.body,
    draftBody: row.draft_body,
    sentAt: row.sent_at,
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

function toContactWithJobAds(row: ContactRow, jobAds: JobAd[]): AdContact & HistoryContact {
  return {
    id: row.id,
    name: row.name,
    title: row.title,
    email: row.email,
    phone: row.phone,
    status: row.status,
    foundAt: row.found_at,
    jobAds,
  };
}

function groupByContact(rows: LinkedJobAdRow[]): Map<number, JobAd[]> {
  const jobAdsByContact = new Map<number, JobAd[]>();
  for (const row of rows) {
    const jobAds = jobAdsByContact.get(row.contact_id) ?? [];
    jobAds.push(toJobAd(row));
    jobAdsByContact.set(row.contact_id, jobAds);
  }
  return jobAdsByContact;
}

export function createSqliteStorage(database: DatabaseSync): Storage {
  const upsertJobAd = database.prepare(`
    INSERT INTO job_ads (source, source_id, title, employer_name, location, ad_url, apply_url, published_at, description, first_seen_at, last_seen_at)
    VALUES (:source, :sourceId, :title, :employerName, :location, :adUrl, :applyUrl, :publishedAt, :description, :seenAt, :seenAt)
    ON CONFLICT (source, source_id) DO UPDATE SET
      title = excluded.title,
      employer_name = excluded.employer_name,
      location = excluded.location,
      ad_url = excluded.ad_url,
      apply_url = excluded.apply_url,
      published_at = excluded.published_at,
      description = coalesce(excluded.description, job_ads.description),
      last_seen_at = excluded.last_seen_at
    RETURNING id
  `);
  const upsertContact = database.prepare(`
    INSERT INTO contacts (identity_key, name, title, email, phone, found_at)
    VALUES (:identityKey, :name, :title, :email, :phone, :foundAt)
    ON CONFLICT (identity_key) DO UPDATE SET
      title = coalesce(excluded.title, contacts.title),
      email = coalesce(excluded.email, contacts.email),
      phone = coalesce(excluded.phone, contacts.phone)
    RETURNING id
  `);
  const linkContactToJobAd = database.prepare(
    "INSERT OR IGNORE INTO contact_job_ads (contact_id, job_ad_id) VALUES (:contactId, :jobAdId)",
  );
  const selectOrphanAds = database.prepare(`
    SELECT * FROM job_ads
    WHERE NOT EXISTS (SELECT 1 FROM contact_job_ads WHERE contact_job_ads.job_ad_id = job_ads.id)
    ORDER BY published_at DESC, id DESC
  `);
  const selectAdContacts = database.prepare(`
    SELECT contacts.* FROM contacts
    WHERE EXISTS (SELECT 1 FROM contact_job_ads WHERE contact_job_ads.contact_id = contacts.id)
    ORDER BY found_at DESC, id DESC
  `);
  const selectAllContacts = database.prepare("SELECT * FROM contacts ORDER BY found_at DESC, id DESC");
  const selectContact = database.prepare("SELECT * FROM contacts WHERE id = :contactId");
  const updateContactStatus = database.prepare("UPDATE contacts SET status = :status WHERE id = :contactId");
  const deleteContact = database.prepare("DELETE FROM contacts WHERE id = :contactId");
  const insertSuppressionMarker = database.prepare(
    "INSERT OR IGNORE INTO suppression_markers (marker) VALUES (:marker)",
  );
  const selectSuppressionMarker = database.prepare("SELECT 1 FROM suppression_markers WHERE marker = :marker");
  const selectLinkedJobAds = database.prepare(`
    SELECT job_ads.*, contact_job_ads.contact_id FROM job_ads
    JOIN contact_job_ads ON contact_job_ads.job_ad_id = job_ads.id
    ORDER BY job_ads.published_at DESC, job_ads.id DESC
  `);
  const upsertMessageDraft = database.prepare(`
    INSERT INTO message_drafts (contact_id, channel, language, subject, body, generated_at)
    VALUES (:contactId, :channel, :language, :subject, :body, :generatedAt)
    ON CONFLICT (contact_id) DO UPDATE SET
      channel = excluded.channel,
      language = excluded.language,
      subject = excluded.subject,
      body = excluded.body,
      generated_at = excluded.generated_at
  `);
  const selectMessageDraft = database.prepare("SELECT * FROM message_drafts WHERE contact_id = :contactId");
  const deleteMessageDraft = database.prepare("DELETE FROM message_drafts WHERE contact_id = :contactId");
  const insertSentMessage = database.prepare(`
    INSERT INTO sent_messages (contact_id, channel, language, subject, body, draft_body, sent_at)
    VALUES (:contactId, :channel, :language, :subject, :body, :draftBody, :sentAt)
  `);
  const selectSentMessages = database.prepare(
    "SELECT * FROM sent_messages WHERE contact_id = :contactId ORDER BY sent_at, id",
  );
  const selectProfileDocument = database.prepare("SELECT content FROM profile_documents WHERE name = ?");
  const upsertProfileDocument = database.prepare(`
    INSERT INTO profile_documents (name, content) VALUES (:name, :content)
    ON CONFLICT (name) DO UPDATE SET content = excluded.content
  `);

  function loadProfileDocument<T>(name: ProfileDocumentName): T | null {
    const row = selectProfileDocument.get(name) as { content: string } | undefined;
    return row ? (JSON.parse(row.content) as T) : null;
  }

  function saveProfileDocument(name: ProfileDocumentName, document: unknown): void {
    upsertProfileDocument.run({ name, content: JSON.stringify(document) });
  }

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

  function withJobAds(rows: ContactRow[]): (AdContact & HistoryContact)[] {
    const jobAdsByContact = groupByContact(selectLinkedJobAds.all() as LinkedJobAdRow[]);
    return rows.map((row) => toContactWithJobAds(row, jobAdsByContact.get(row.id) ?? []));
  }

  return {
    saveFoundJobAd(jobAd: FoundJobAd, seenAt: string) {
      const { contactPersons, ...columns } = jobAd;
      const { id } = upsertJobAd.get({ ...columns, seenAt }) as { id: number };
      return id;
    },

    saveAdContact(person: IdentifiedContactPerson, jobAdId: number, foundAt: string) {
      inTransaction(database, () => {
        const { id: contactId } = upsertContact.get({ ...person, foundAt }) as { id: number };
        linkContactToJobAd.run({ contactId, jobAdId });
      });
    },

    listOrphanAds() {
      return (selectOrphanAds.all() as JobAdRow[]).map(toJobAd);
    },

    listAdContacts() {
      return withJobAds(selectAdContacts.all() as ContactRow[]);
    },

    listAllContacts() {
      return withJobAds(selectAllContacts.all() as ContactRow[]);
    },

    findContact(contactId: number) {
      const row = selectContact.get({ contactId }) as ContactRow | undefined;
      if (row === undefined) return null;
      const [contact] = withJobAds([row]);
      return contact;
    },

    setContactStatus(contactId: number, status: ContactStatus) {
      updateContactStatus.run({ contactId, status });
    },

    deleteContactAndSuppress(contactId: number, suppressionMarkers: string[]) {
      inTransaction(database, () => {
        suppressionMarkers.forEach((marker) => insertSuppressionMarker.run({ marker }));
        deleteContact.run({ contactId });
      });
    },

    isSuppressed(suppressionMarkers: string[]) {
      return suppressionMarkers.some((marker) => selectSuppressionMarker.get({ marker }) !== undefined);
    },

    saveMessageDraft(draft: MessageDraft) {
      upsertMessageDraft.run(draft);
    },

    findMessageDraft(contactId: number) {
      const row = selectMessageDraft.get({ contactId }) as MessageDraftRow | undefined;
      return row ? toMessageDraft(row) : null;
    },

    recordSentMessage(sentMessage: Omit<SentMessage, "id">, newStatus: ContactStatus) {
      inTransaction(database, () => {
        insertSentMessage.run(sentMessage);
        deleteMessageDraft.run({ contactId: sentMessage.contactId });
        updateContactStatus.run({ contactId: sentMessage.contactId, status: newStatus });
      });
    },

    listSentMessages(contactId: number) {
      return (selectSentMessages.all({ contactId }) as SentMessageRow[]).map(toSentMessage);
    },

    loadTargetProfile() {
      return loadProfileDocument<TargetProfile>("target-profile");
    },

    saveTargetProfile(targetProfile: TargetProfile) {
      saveProfileDocument("target-profile", targetProfile);
    },

    loadAboutMe() {
      return loadProfileDocument<AboutMe>("about-me");
    },

    saveAboutMe(aboutMe: AboutMe) {
      saveProfileDocument("about-me", aboutMe);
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
