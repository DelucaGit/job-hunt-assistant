import type { DatabaseSync } from "node:sqlite";
import type {
  AdContact,
  ContactResearchFact,
  ContactStatus,
  FoundJobAd,
  IdentifiedFoundContact,
  JobAd,
  JobAdSourceName,
  Storage,
} from "@/core";
import { inTransaction } from "./transaction";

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
  first_seen_at: string;
  last_seen_at: string;
};

type ContactRow = {
  id: number;
  name: string;
  title: string | null;
  email: string | null;
  phone: string | null;
  linkedin_url: string | null;
  status: ContactStatus;
  found_at: string;
};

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
    firstSeenAt: row.first_seen_at,
    lastSeenAt: row.last_seen_at,
  };
}

function toAdContact(row: ContactRow, jobAds: JobAd[], research: ContactResearchFact[]): AdContact {
  return {
    id: row.id,
    name: row.name,
    title: row.title,
    email: row.email,
    phone: row.phone,
    linkedInUrl: row.linkedin_url,
    research,
    status: row.status,
    foundAt: row.found_at,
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
      requires_experience, ad_url, apply_url, published_at, first_seen_at, last_seen_at)
    VALUES (:source, :sourceId, :title, :employerName, :employerOrganizationNumber, :location, :remote,
      :requiresExperience, :adUrl, :applyUrl, :publishedAt, :seenAt, :seenAt)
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
      last_seen_at = excluded.last_seen_at
    RETURNING *
  `);
  const selectContactIdByIdentityKey = database.prepare("SELECT id FROM contacts WHERE identity_key = :identityKey");
  const upsertContact = database.prepare(`
    INSERT INTO contacts (identity_key, name, title, email, phone, linkedin_url, found_at)
    VALUES (:identityKey, :name, :title, :email, :phone, :linkedInUrl, :foundAt)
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
  const linkContactToJobAd = database.prepare(
    "INSERT OR IGNORE INTO contact_job_ads (contact_id, job_ad_id) VALUES (:contactId, :jobAdId)",
  );
  const updateContactSearchedAt = database.prepare(
    "UPDATE job_ads SET contact_searched_at = :searchedAt WHERE id = :jobAdId",
  );
  const countContactsByStatus = database.prepare("SELECT count(*) AS count FROM contacts WHERE status = :status");
  const orphanAdsCondition =
    "NOT EXISTS (SELECT 1 FROM contact_job_ads WHERE contact_job_ads.job_ad_id = job_ads.id)";
  const selectOrphanAds = database.prepare(`SELECT * FROM job_ads WHERE ${orphanAdsCondition}`);
  const selectOrphanAdsAwaitingContactSearch = database.prepare(
    `SELECT * FROM job_ads WHERE ${orphanAdsCondition} AND contact_searched_at IS NULL`,
  );
  const selectAdContacts = database.prepare(`
    SELECT contacts.* FROM contacts
    WHERE EXISTS (SELECT 1 FROM contact_job_ads WHERE contact_job_ads.contact_id = contacts.id)
  `);
  const selectLinkedJobAds = database.prepare(`
    SELECT job_ads.*, contact_job_ads.contact_id FROM job_ads
    JOIN contact_job_ads ON contact_job_ads.job_ad_id = job_ads.id
  `);
  const selectResearch = database.prepare("SELECT contact_id, fact, source_url FROM contact_research ORDER BY id");

  return {
    saveFoundJobAd(jobAd: FoundJobAd, seenAt: string) {
      const { contactPersons, ...columns } = jobAd;
      const row = upsertJobAd.get({
        ...columns,
        remote: toFlag(columns.remote),
        requiresExperience: toFlag(columns.requiresExperience),
        seenAt,
      }) as JobAdRow;
      return toJobAd(row);
    },

    linkKnownContact(identityKey: string, jobAdId: number) {
      const known = selectContactIdByIdentityKey.get({ identityKey }) as { id: number } | undefined;
      if (!known) return false;
      linkContactToJobAd.run({ contactId: known.id, jobAdId });
      return true;
    },

    saveNewAdContact(contact: IdentifiedFoundContact, jobAdId: number, foundAt: string) {
      const { research, ...person } = contact;
      inTransaction(database, () => {
        const { id: contactId } = upsertContact.get({ ...person, foundAt }) as { id: number };
        research.forEach((fact) => insertResearchFact.run({ contactId, ...fact }));
        linkContactToJobAd.run({ contactId, jobAdId });
      });
    },

    markContactSearched(jobAdId: number, searchedAt: string) {
      updateContactSearchedAt.run({ jobAdId, searchedAt });
    },

    countContactsWithStatus(status: ContactStatus) {
      const { count } = countContactsByStatus.get({ status }) as { count: number };
      return count;
    },

    listOrphanAds() {
      return (selectOrphanAds.all() as JobAdRow[]).map(toJobAd);
    },

    listOrphanAdsAwaitingContactSearch() {
      return (selectOrphanAdsAwaitingContactSearch.all() as JobAdRow[]).map(toJobAd);
    },

    listAdContacts() {
      const jobAdsByContact = groupByContact(selectLinkedJobAds.all() as LinkedJobAdRow[], toJobAd);
      const researchByContact = groupByContact(selectResearch.all() as ResearchRow[], toResearchFact);
      return (selectAdContacts.all() as ContactRow[]).map((row) =>
        toAdContact(row, jobAdsByContact.get(row.id) ?? [], researchByContact.get(row.id) ?? []),
      );
    },
  };
}
