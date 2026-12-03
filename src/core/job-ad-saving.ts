import { isDuplicateJobAd, keptAndMergedVersions } from "./job-ad";
import type { FoundJobAd, JobAd, StoredJobAd } from "./job-ad";
import type { Storage } from "./ports";

export function createJobAdSaving(storage: Storage): (foundJobAd: FoundJobAd, seenAt: string) => JobAd | null {
  function openVersionOf(saved: StoredJobAd): StoredJobAd | null {
    const kept = saved.mergedInto === null ? saved : storage.findJobAd(saved.mergedInto);
    return kept === null || kept.closedAt !== null ? null : kept;
  }

  function mergeDuplicateJobAd(saved: StoredJobAd): StoredJobAd {
    const twin = storage.listOpenJobAds().find((other) => other.id !== saved.id && isDuplicateJobAd(other, saved));
    if (twin === undefined) return saved;
    const [kept, merged] = keptAndMergedVersions(twin, saved);
    storage.mergeJobAd(merged.id, kept.id);
    return kept;
  }

  return (foundJobAd, seenAt) => {
    const saved = storage.saveFoundJobAd(foundJobAd, seenAt);
    const open = openVersionOf(saved);
    if (open === null) return null;
    return open.id === saved.id ? mergeDuplicateJobAd(saved) : open;
  };
}
