import type { ContactStatus } from "./contact";

const daysUntilUntouchedNewContactsAreDeleted = 30;
const monthsUntilUnansweredContactsLoseProfileData = 6;
const millisecondsPerDay = 24 * 60 * 60 * 1000;

export const untouchedContactStatuses: ContactStatus[] = ["New"];

export const unansweredContactStatuses: ContactStatus[] = ["Contacted", "Accepted", "Follow Up"];

export function untouchedNewContactCutoff(now: Date): string {
  return new Date(now.getTime() - daysUntilUntouchedNewContactsAreDeleted * millisecondsPerDay).toISOString();
}

export function unansweredContactCutoff(now: Date): string {
  const cutoff = new Date(now);
  cutoff.setMonth(cutoff.getMonth() - monthsUntilUnansweredContactsLoseProfileData);
  return cutoff.toISOString();
}
