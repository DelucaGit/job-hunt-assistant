import type { DatabaseSync } from "node:sqlite";
import type { AboutMe, FoundJobAd, JobAdSourceName, OrphanAd, Storage, TargetProfile } from "@/core";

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

  return {
    saveFoundJobAd(jobAd: FoundJobAd, seenAt: string) {
      upsertJobAd.run({ ...jobAd, seenAt });
    },

    listOrphanAds() {
      return (selectOrphanAds.all() as JobAdRow[]).map(toJobAd);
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
  };
}
