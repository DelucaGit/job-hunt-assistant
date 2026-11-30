import type { ContactStatus } from "./contact";

export type StatusChange = "Contacted" | "Replied" | "Dismissed";

const tabStatuses: ContactStatus[] = ["New", "Follow Up"];

const statusChangesFrom: Record<ContactStatus, StatusChange[]> = {
  New: ["Contacted", "Dismissed"],
  Contacted: ["Replied", "Dismissed"],
  Accepted: ["Replied", "Dismissed"],
  "Follow Up": ["Contacted", "Replied", "Dismissed"],
  Replied: [],
  Dismissed: [],
};

export function belongsInTabs(status: ContactStatus): boolean {
  return tabStatuses.includes(status);
}

export function allowedStatusChanges(status: ContactStatus): StatusChange[] {
  return statusChangesFrom[status];
}

export function assertStatusChangeAllowed(from: ContactStatus, to: StatusChange): void {
  if (!allowedStatusChanges(from).includes(to)) {
    throw new Error(`A ${from} Contact cannot be marked ${to}.`);
  }
}
