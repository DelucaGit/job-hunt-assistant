import type { DatabaseSync } from "node:sqlite";
import type {
  AboutMe,
  AdContact,
  AdSummary,
  Channel,
  Company,
  CompanyOrigin,
  CompanyStanding,
  ContactProfile,
  ContactResearchFact,
  FoundCompany,
  ContactStatus,
  ContactStatusRecord,
  DailyRunEnding,
  DailyRunRecord,
  FollowUpReason,
  FoundJobAd,
  HistoryContact,
  IdentifiedFoundContact,
  JobAd,
  JobAdSourceName,
  MessageDraft,
  OrphanAd,
  SentMessage,
  Storage,
  StoredJobAd,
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
  employer_organization_number: string | null;
  location: string | null;
  remote: number;
  requires_experience: number | null;
  ad_url: string;
  apply_url: string;
  published_at: string;
  description: string | null;
  first_seen_at: string;
  last_seen_at: string;
  closes_at: string | null;
  closed_at: string | null;
  merged_into: number | null;
  names_contact_person: number;
  seen_at: string | null;
};

type ContactRow = {
  id: number;
  name: string;
  title: string | null;
  email: string | null;
  phone: string | null;
  linkedin_url: string | null;
  status: ContactStatus;
  company_name: string;
  found_at: string;
  status_changed_at: string;
  accepted_at: string | null;
  follow_up_reason: FollowUpReason | null;
  latest_sent_channel: Channel | null;
  seen_at: string | null;
};

type CompanyRow = {
  id: number;
  name: string;
  location: string | null;
  remote: number;
  origin: CompanyOrigin;
  standing: CompanyStanding;
  cold_contacts_searched_at: string | null;
  career_page_read_at: string | null;
};

function toCompany(row: CompanyRow): Company {
  return {
    id: row.id,
    name: row.name,
    location: row.location,
    remote: row.remote === 1,
    origin: row.origin,
    standing: row.standing,
    coldContactsSearchedAt: row.cold_contacts_searched_at,
    careerPageReadAt: row.career_page_read_at,
  };
}

type LinkedJobAdRow = JobAdRow & { contact_id: number };

type ResearchRow = { contact_id: number; fact: string; source_url: string };

function toJobAd(row: JobAdRow): JobAd {
  return {
    id: row.id,
    source: row.source,
    sourceId: row.source_id,
    title: row.title,
    employerName: row.employer_name,
    employerOrganizationNumber: row.employer_organization_number,
    location: row.location,
    remote: row.remote === 1,
    requiresExperience: row.requires_experience === null ? null : row.requires_experience === 1,
    adUrl: row.ad_url,
    applyUrl: row.apply_url,
    publishedAt: row.published_at,
    closesAt: row.closes_at,
    description: row.description,
    firstSeenAt: row.first_seen_at,
    lastSeenAt: row.last_seen_at,
  };
}

function toOrphanAd(row: JobAdRow): OrphanAd {
  return { ...toJobAd(row), isUnseen: row.seen_at === null };
}

function toStoredJobAd(row: JobAdRow): StoredJobAd {
  return {
    ...toJobAd(row),
    namesContactPerson: row.names_contact_person === 1,
    mergedInto: row.merged_into,
    closedAt: row.closed_at,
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
  message_id: string | null;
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
    messageId: row.message_id,
  };
}

type DailyRunRow = {
  run_date: string;
  state: DailyRunRecord["state"];
  started_at: string;
  finished_at: string | null;
  job_ads_found: number | null;
  contacts_added: number | null;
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
  return {
    runDate,
    state: "finished",
    startedAt,
    finishedAt,
    jobAdsFound: row.job_ads_found ?? 0,
    contactsAdded: row.contacts_added ?? 0,
  };
}

function toContactWithJobAds(
  row: ContactRow,
  jobAds: JobAd[],
  research: ContactResearchFact[],
): AdContact & HistoryContact {
  return {
    id: row.id,
    name: row.name,
    title: row.title,
    email: row.email,
    phone: row.phone,
    linkedInUrl: row.linkedin_url,
    research,
    status: row.status,
    companyName: row.company_name,
    foundAt: row.found_at,
    statusChangedAt: row.status_changed_at,
    acceptedAt: row.accepted_at,
    followUpReason: row.follow_up_reason,
    latestSentChannel: row.latest_sent_channel,
    isUnseen: row.seen_at === null,
    jobAds,
  };
}

function groupByContact<Row extends { contact_id: number }, Item>(
  rows: Row[],
  toItem: (row: Row) => Item,
): Map<number, Item[]> {
  const itemsByContact = new Map<number, Item[]>();
  for (const row of rows) {
    const items = itemsByContact.get(row.contact_id) ?? [];
    items.push(toItem(row));
    itemsByContact.set(row.contact_id, items);
  }
  return itemsByContact;
}

function toResearchFact(row: ResearchRow): ContactResearchFact {
  return { fact: row.fact, sourceUrl: row.source_url };
}

function toFlag(value: boolean | null): number | null {
  return value === null ? null : Number(value);
}

export function createSqliteStorage(database: DatabaseSync): Storage {
  const upsertJobAd = database.prepare(`
    INSERT INTO job_ads (source, source_id, title, employer_name, employer_organization_number, location, remote,
      requires_experience, ad_url, apply_url, published_at, closes_at, description, names_contact_person,
      first_seen_at, last_seen_at)
    VALUES (:source, :sourceId, :title, :employerName, :employerOrganizationNumber, :location, :remote,
      :requiresExperience, :adUrl, :applyUrl, :publishedAt, :closesAt, :description, :namesContactPerson,
      :seenAt, :seenAt)
    ON CONFLICT (source, source_id) DO UPDATE SET
      title = excluded.title,
      employer_name = excluded.employer_name,
      employer_organization_number = excluded.employer_organization_number,
      location = excluded.location,
      remote = excluded.remote,
      requires_experience = excluded.requires_experience,
      ad_url = excluded.ad_url,
      apply_url = excluded.apply_url,
      published_at = excluded.published_at,
      closes_at = coalesce(excluded.closes_at, job_ads.closes_at),
      description = coalesce(excluded.description, job_ads.description),
      names_contact_person = excluded.names_contact_person,
      last_seen_at = excluded.last_seen_at
    RETURNING *
  `);
  const selectJobAd = database.prepare("SELECT * FROM job_ads WHERE id = :jobAdId");
  const openJobAdCondition = "job_ads.closed_at IS NULL AND job_ads.merged_into IS NULL";
  const selectOpenJobAds = database.prepare(`SELECT * FROM job_ads WHERE ${openJobAdCondition} ORDER BY id`);
  const updateJobAdSeenAt = database.prepare(
    "UPDATE job_ads SET seen_at = :seenAt WHERE id = :jobAdId AND seen_at IS NULL",
  );
  const repointMergedJobAds = database.prepare(
    "UPDATE job_ads SET merged_into = :keptJobAdId WHERE id = :mergedJobAdId OR merged_into = :mergedJobAdId",
  );
  const moveContactLinks = database.prepare(`
    INSERT OR IGNORE INTO contact_job_ads (contact_id, job_ad_id)
    SELECT contact_id, :keptJobAdId FROM contact_job_ads WHERE job_ad_id = :mergedJobAdId
  `);
  const deleteContactLinks = database.prepare("DELETE FROM contact_job_ads WHERE job_ad_id = :jobAdId");
  const closeJobAdAndMergedVersions = database.prepare(
    "UPDATE job_ads SET closed_at = :closedAt WHERE (id = :jobAdId OR merged_into = :jobAdId) AND closed_at IS NULL",
  );
  const selectContactIdByIdentityKey = database.prepare("SELECT id FROM contacts WHERE identity_key = :identityKey");
  const upsertContact = database.prepare(`
    INSERT INTO contacts (identity_key, name, title, email, phone, linkedin_url, company_name, found_at,
      status_changed_at, last_activity_at)
    VALUES (:identityKey, :name, :title, :email, :phone, :linkedInUrl, :companyName, :foundAt, :foundAt, :foundAt)
    ON CONFLICT (identity_key) DO UPDATE SET
      title = coalesce(excluded.title, contacts.title),
      email = coalesce(excluded.email, contacts.email),
      phone = coalesce(excluded.phone, contacts.phone),
      linkedin_url = coalesce(excluded.linkedin_url, contacts.linkedin_url)
    RETURNING id
  `);
  const insertResearchFact = database.prepare(
    "INSERT INTO contact_research (contact_id, fact, source_url) VALUES (:contactId, :fact, :sourceUrl)",
  );
  const updateContactLinkedInUrl = database.prepare(
    "UPDATE contacts SET linkedin_url = coalesce(:linkedInUrl, linkedin_url) WHERE id = :contactId",
  );
  const linkContactToJobAd = database.prepare(
    "INSERT OR IGNORE INTO contact_job_ads (contact_id, job_ad_id) VALUES (:contactId, :jobAdId)",
  );
  const updateContactSearchedAt = database.prepare(
    "UPDATE job_ads SET contact_searched_at = :searchedAt WHERE id = :jobAdId",
  );
  const orphanAdsCondition = `${openJobAdCondition}
    AND NOT EXISTS (SELECT 1 FROM contact_job_ads WHERE contact_job_ads.job_ad_id = job_ads.id)`;
  const selectOrphanAds = database.prepare(`SELECT * FROM job_ads WHERE ${orphanAdsCondition}`);
  const selectOrphanAdsAwaitingContactSearch = database.prepare(
    `SELECT * FROM job_ads WHERE ${orphanAdsCondition} AND contact_searched_at IS NULL`,
  );
  const contactColumns = `contacts.*, (
    SELECT channel FROM sent_messages WHERE sent_messages.contact_id = contacts.id ORDER BY sent_at DESC, id DESC LIMIT 1
  ) AS latest_sent_channel`;
  const selectAdContacts = database.prepare(`
    SELECT ${contactColumns} FROM contacts
    WHERE EXISTS (
      SELECT 1 FROM contact_job_ads JOIN job_ads ON job_ads.id = contact_job_ads.job_ad_id
      WHERE contact_job_ads.contact_id = contacts.id AND ${openJobAdCondition}
    )
  `);
  const selectAllContacts = database.prepare(`SELECT ${contactColumns} FROM contacts ORDER BY found_at DESC, id DESC`);
  const selectContact = database.prepare(`SELECT ${contactColumns} FROM contacts WHERE id = :contactId`);
  const updateContactStatus = database.prepare(`
    UPDATE contacts SET status = :status, status_changed_at = :statusChangedAt, accepted_at = :acceptedAt,
      follow_up_reason = :followUpReason
    WHERE id = :contactId
  `);
  const updateContactEmail = database.prepare("UPDATE contacts SET email = :email WHERE id = :contactId");
  const deleteContact = database.prepare("DELETE FROM contacts WHERE id = :contactId");
  const updateContactLastActivity = database.prepare(
    "UPDATE contacts SET last_activity_at = max(last_activity_at, :activeAt) WHERE id = :contactId",
  );
  const updateContactSeenAt = database.prepare(
    "UPDATE contacts SET seen_at = :seenAt WHERE id = :contactId AND seen_at IS NULL",
  );
  const clearContactSeenAt = database.prepare("UPDATE contacts SET seen_at = NULL WHERE id = :contactId");
  const selectContactsLastActiveBefore = database.prepare(
    `SELECT ${contactColumns} FROM contacts
     WHERE status IN (SELECT value FROM json_each(:statuses)) AND last_activity_at < :before`,
  );
  const selectContactsStatusChangedBefore = database.prepare(
    `SELECT ${contactColumns} FROM contacts
     WHERE status IN (SELECT value FROM json_each(:statuses)) AND status_changed_at < :before`,
  );
  const deleteResearchOf = database.prepare("DELETE FROM contact_research WHERE contact_id = :contactId");
  const insertSuppressionMarker = database.prepare(
    "INSERT OR IGNORE INTO suppression_markers (marker) VALUES (:marker)",
  );
  const selectSuppressionMarker = database.prepare("SELECT 1 FROM suppression_markers WHERE marker = :marker");
  const selectLinkedJobAds = database.prepare(`
    SELECT job_ads.*, contact_job_ads.contact_id FROM job_ads
    JOIN contact_job_ads ON contact_job_ads.job_ad_id = job_ads.id
    WHERE ${openJobAdCondition}
  `);
  const selectResearch = database.prepare("SELECT contact_id, fact, source_url FROM contact_research ORDER BY id");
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
    INSERT INTO sent_messages (contact_id, channel, language, subject, body, draft_body, sent_at, message_id)
    VALUES (:contactId, :channel, :language, :subject, :body, :draftBody, :sentAt, :messageId)
  `);
  const selectSentMessages = database.prepare(
    "SELECT * FROM sent_messages WHERE contact_id = :contactId ORDER BY sent_at, id",
  );
  const selectRecentSentMessages = database.prepare(
    "SELECT * FROM sent_messages ORDER BY sent_at DESC, id DESC LIMIT :limit",
  );
  const upsertPastedProfile = database.prepare(`
    INSERT INTO pasted_profiles (contact_id, text, pasted_at) VALUES (:contactId, :text, :pastedAt)
    ON CONFLICT (contact_id) DO UPDATE SET text = excluded.text, pasted_at = excluded.pasted_at
  `);
  const deletePastedProfileOf = database.prepare("DELETE FROM pasted_profiles WHERE contact_id = :contactId");
  const selectPastedProfile = database.prepare("SELECT text FROM pasted_profiles WHERE contact_id = :contactId");
  const upsertAdSummary = database.prepare(`
    INSERT INTO ad_summaries (job_ad_id, summary, summarized_text, summarized_at)
    VALUES (:jobAdId, :summary, :summarizedText, :summarizedAt)
    ON CONFLICT (job_ad_id) DO UPDATE SET summary = excluded.summary, summarized_text = excluded.summarized_text,
      summarized_at = excluded.summarized_at
  `);
  const selectAdSummary = database.prepare(
    "SELECT summary, summarized_text FROM ad_summaries WHERE job_ad_id = :jobAdId",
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
      job_ads_found = NULL,
      contacts_added = NULL
  `);
  const updateDailyRunEnding = database.prepare(`
    UPDATE daily_runs
    SET state = :state, finished_at = :finishedAt, job_ads_found = :jobAdsFound, contacts_added = :contactsAdded
    WHERE run_date = :runDate
  `);

  const selectCompanies = database.prepare("SELECT * FROM companies ORDER BY name");
  const selectCompany = database.prepare("SELECT * FROM companies WHERE id = :companyId");
  const insertCompanyUnlessKnown = database.prepare(`
    INSERT INTO companies (company_key, name, location, remote, origin, standing)
    VALUES (:companyKey, :name, :location, :remote, :origin, 'target')
    ON CONFLICT (company_key) DO NOTHING
  `);
  const upsertCompanyStanding = database.prepare(`
    INSERT INTO companies (company_key, name, location, remote, origin, standing)
    VALUES (:companyKey, :name, :location, :remote, :origin, :standing)
    ON CONFLICT (company_key) DO UPDATE SET
      standing = excluded.standing,
      location = coalesce(excluded.location, companies.location),
      remote = max(excluded.remote, companies.remote)
  `);
  const updateCompanyStanding = database.prepare("UPDATE companies SET standing = :standing WHERE id = :companyId");
  const updateColdContactsSearchedAt = database.prepare(
    "UPDATE companies SET cold_contacts_searched_at = :searchedAt WHERE id = :companyId",
  );
  const updateCareerPageReadAt = database.prepare(
    "UPDATE companies SET career_page_read_at = :readAt WHERE id = :companyId",
  );

  function companyColumns(company: FoundCompany, companyKey: string, origin: CompanyOrigin) {
    return { companyKey, name: company.name, location: company.location, remote: Number(company.remote), origin };
  }

  function saveContactWithResearch(contact: IdentifiedFoundContact, companyName: string, foundAt: string): number {
    const { research, ...person } = contact;
    const { id: contactId } = upsertContact.get({ ...person, companyName, foundAt }) as { id: number };
    research.forEach((fact) => insertResearchFact.run({ contactId, ...fact }));
    return contactId;
  }

  function saveStatusRecord(contactId: number, statusRecord: ContactStatusRecord): void {
    const { status, statusChangedAt, acceptedAt, followUpReason } = statusRecord;
    updateContactStatus.run({ contactId, status, statusChangedAt, acceptedAt, followUpReason });
  }

  function withJobAds(rows: ContactRow[]): (AdContact & HistoryContact)[] {
    const jobAdsByContact = groupByContact(selectLinkedJobAds.all() as LinkedJobAdRow[], toJobAd);
    const researchByContact = groupByContact(selectResearch.all() as ResearchRow[], toResearchFact);
    return rows.map((row) =>
      toContactWithJobAds(row, jobAdsByContact.get(row.id) ?? [], researchByContact.get(row.id) ?? []),
    );
  }

  return {
    saveFoundJobAd(jobAd: FoundJobAd, seenAt: string) {
      const { contactPersons, ...columns } = jobAd;
      const row = upsertJobAd.get({
        ...columns,
        remote: toFlag(columns.remote),
        requiresExperience: toFlag(columns.requiresExperience),
        namesContactPerson: Number(contactPersons.length > 0),
        seenAt,
      }) as JobAdRow;
      return toStoredJobAd(row);
    },

    findJobAd(jobAdId: number) {
      const row = selectJobAd.get({ jobAdId }) as JobAdRow | undefined;
      return row ? toStoredJobAd(row) : null;
    },

    listOpenJobAds() {
      return (selectOpenJobAds.all() as JobAdRow[]).map(toStoredJobAd);
    },

    mergeJobAd(mergedJobAdId: number, keptJobAdId: number) {
      inTransaction(database, () => {
        repointMergedJobAds.run({ mergedJobAdId, keptJobAdId });
        moveContactLinks.run({ mergedJobAdId, keptJobAdId });
        deleteContactLinks.run({ jobAdId: mergedJobAdId });
      });
    },

    closeJobAds(jobAdIds: number[], closedAt: string) {
      inTransaction(database, () => {
        jobAdIds.forEach((jobAdId) => closeJobAdAndMergedVersions.run({ jobAdId, closedAt }));
      });
    },

    markJobAdsSeen(jobAdIds: number[], seenAt: string) {
      inTransaction(database, () => {
        jobAdIds.forEach((jobAdId) => updateJobAdSeenAt.run({ jobAdId, seenAt }));
      });
    },

    linkKnownContact(identityKey: string, jobAdId: number) {
      const known = selectContactIdByIdentityKey.get({ identityKey }) as { id: number } | undefined;
      if (!known) return false;
      linkContactToJobAd.run({ contactId: known.id, jobAdId });
      return true;
    },

    isKnownContact(identityKey: string) {
      return selectContactIdByIdentityKey.get({ identityKey }) !== undefined;
    },

    saveNewAdContact(contact: IdentifiedFoundContact, companyName: string, jobAdId: number, foundAt: string) {
      inTransaction(database, () => {
        const contactId = saveContactWithResearch(contact, companyName, foundAt);
        linkContactToJobAd.run({ contactId, jobAdId });
      });
    },

    saveContactProfile(contactId: number, profile: ContactProfile) {
      inTransaction(database, () => {
        updateContactLinkedInUrl.run({ contactId, linkedInUrl: profile.linkedInUrl });
        profile.research.forEach((fact) => insertResearchFact.run({ contactId, ...fact }));
      });
    },

    saveNewColdContact(contact: IdentifiedFoundContact, companyName: string, foundAt: string) {
      inTransaction(database, () => saveContactWithResearch(contact, companyName, foundAt));
    },

    markContactSearched(jobAdId: number, searchedAt: string) {
      updateContactSearchedAt.run({ jobAdId, searchedAt });
    },

    listOrphanAds() {
      return (selectOrphanAds.all() as JobAdRow[]).map(toOrphanAd);
    },

    listOrphanAdsAwaitingContactSearch() {
      return (selectOrphanAdsAwaitingContactSearch.all() as JobAdRow[]).map(toOrphanAd);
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

    saveContactStatus(contactId: number, statusRecord: ContactStatusRecord) {
      saveStatusRecord(contactId, statusRecord);
    },

    saveContactEmail(contactId: number, email: string) {
      updateContactEmail.run({ contactId, email });
    },

    deleteContactAndSuppress(contactId: number, suppressionMarkers: string[]) {
      inTransaction(database, () => {
        suppressionMarkers.forEach((marker) => insertSuppressionMarker.run({ marker }));
        deleteContact.run({ contactId });
      });
    },

    recordContactActivity(contactId: number, activeAt: string) {
      updateContactLastActivity.run({ contactId, activeAt });
    },

    markContactSeen(contactId: number, seenAt: string) {
      updateContactSeenAt.run({ contactId, seenAt });
    },

    markContactUnseen(contactId: number) {
      clearContactSeenAt.run({ contactId });
    },

    listContactsLastActiveBefore(statuses: ContactStatus[], before: string) {
      const rows = selectContactsLastActiveBefore.all({ statuses: JSON.stringify(statuses), before }) as ContactRow[];
      return rows.length === 0 ? [] : withJobAds(rows);
    },

    listContactsStatusChangedBefore(statuses: ContactStatus[], before: string) {
      const rows = selectContactsStatusChangedBefore.all({
        statuses: JSON.stringify(statuses),
        before,
      }) as ContactRow[];
      return rows.length === 0 ? [] : withJobAds(rows);
    },

    deleteContactResearchAndPastedProfile(contactId: number) {
      inTransaction(database, () => {
        deleteResearchOf.run({ contactId });
        deletePastedProfileOf.run({ contactId });
      });
    },

    listCompanies() {
      return (selectCompanies.all() as CompanyRow[]).map(toCompany);
    },

    findCompany(companyId: number) {
      const row = selectCompany.get({ companyId }) as CompanyRow | undefined;
      return row ? toCompany(row) : null;
    },

    addCompanyIfNew(company: FoundCompany, companyKey: string, origin: CompanyOrigin) {
      insertCompanyUnlessKnown.run(companyColumns(company, companyKey, origin));
    },

    saveCompanyStanding(company: FoundCompany, companyKey: string, origin: CompanyOrigin, standing: CompanyStanding) {
      upsertCompanyStanding.run({ ...companyColumns(company, companyKey, origin), standing });
    },

    setCompanyStanding(companyId: number, standing: CompanyStanding) {
      updateCompanyStanding.run({ companyId, standing });
    },

    markColdContactsSearched(companyId: number, searchedAt: string) {
      updateColdContactsSearchedAt.run({ companyId, searchedAt });
    },

    markCareerPagesRead(companyIds: number[], readAt: string) {
      inTransaction(database, () => {
        companyIds.forEach((companyId) => updateCareerPageReadAt.run({ companyId, readAt }));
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

    recordSentMessage(sentMessage: Omit<SentMessage, "id">, statusRecord: ContactStatusRecord) {
      inTransaction(database, () => {
        insertSentMessage.run(sentMessage);
        deleteMessageDraft.run({ contactId: sentMessage.contactId });
        saveStatusRecord(sentMessage.contactId, statusRecord);
      });
    },

    listSentMessages(contactId: number) {
      return (selectSentMessages.all({ contactId }) as SentMessageRow[]).map(toSentMessage);
    },

    listRecentSentMessages(limit: number) {
      return (selectRecentSentMessages.all({ limit }) as SentMessageRow[]).map(toSentMessage);
    },

    savePastedProfile(contactId: number, text: string, pastedAt: string) {
      upsertPastedProfile.run({ contactId, text, pastedAt });
    },

    deletePastedProfile(contactId: number) {
      deletePastedProfileOf.run({ contactId });
    },

    findPastedProfile(contactId: number) {
      const row = selectPastedProfile.get({ contactId }) as { text: string } | undefined;
      return row ? row.text : null;
    },

    saveAdSummary(jobAdId: number, summary: AdSummary, summarizedText: string, summarizedAt: string) {
      upsertAdSummary.run({ jobAdId, summary: JSON.stringify(summary), summarizedText, summarizedAt });
    },

    findAdSummary(jobAdId: number) {
      const row = selectAdSummary.get({ jobAdId }) as { summary: string; summarized_text: string } | undefined;
      return row ? { summary: JSON.parse(row.summary) as AdSummary, summarizedText: row.summarized_text } : null;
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
        contactsAdded: ending.state === "finished" ? ending.contactsAdded : null,
      });
    },
  };
}
