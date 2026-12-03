const globalForContactWork = globalThis as unknown as { jobHuntContactWork?: Set<number> };

function jobAdsInWork(): Set<number> {
  globalForContactWork.jobHuntContactWork ??= new Set();
  return globalForContactWork.jobHuntContactWork;
}

export function markContactWorkStarted(jobAdId: number): void {
  jobAdsInWork().add(jobAdId);
}

export function markContactWorkFinished(jobAdId: number): void {
  jobAdsInWork().delete(jobAdId);
}

export function contactWorkInProgress(): number {
  return jobAdsInWork().size;
}
