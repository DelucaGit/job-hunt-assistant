import type { JobAd } from "@/core";

const goneStatuses = new Set([404, 410]);
const removalCheckTimeoutMilliseconds = 15_000;

async function isGone(jobAd: JobAd): Promise<boolean> {
  try {
    const response = await fetch(jobAd.adUrl, {
      redirect: "follow",
      signal: AbortSignal.timeout(removalCheckTimeoutMilliseconds),
    });
    return goneStatuses.has(response.status);
  } catch {
    return false;
  }
}

export async function findGoneJobAds(jobAds: JobAd[]): Promise<JobAd[]> {
  const gone: JobAd[] = [];
  for (const jobAd of jobAds) {
    if (await isGone(jobAd)) gone.push(jobAd);
  }
  return gone;
}
