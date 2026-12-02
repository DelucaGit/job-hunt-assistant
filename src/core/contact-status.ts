import type { Contact, ContactStatus, ContactStatusRecord, FollowUpReason } from "./contact";

export type StatusChange = "Contacted" | "Accepted" | "Replied" | "Dismissed";

type ConnectionState = Pick<Contact, "latestSentChannel" | "acceptedAt">;

type FollowUpCandidate = ConnectionState & Pick<Contact, "status" | "statusChangedAt">;

const tabStatuses: ContactStatus[] = ["New", "Follow Up"];

const statusChangesFrom: Record<ContactStatus, StatusChange[]> = {
  New: ["Contacted", "Dismissed"],
  Contacted: ["Accepted", "Replied", "Dismissed"],
  Accepted: ["Replied", "Dismissed"],
  "Follow Up": ["Contacted", "Accepted", "Replied", "Dismissed"],
  Replied: [],
  Dismissed: [],
};

const millisecondsPerDay = 24 * 60 * 60 * 1000;

const daysToWaitFor: Record<FollowUpReason, number> = {
  "No reply": 7,
  "Connection request not accepted": 14,
};

export function belongsInTabs(status: ContactStatus): boolean {
  return tabStatuses.includes(status);
}

export function allowedStatusChanges(status: ContactStatus): StatusChange[] {
  return statusChangesFrom[status];
}

export function awaitsConnectionAcceptance(contact: ConnectionState): boolean {
  return contact.latestSentChannel === "Connection Note" && contact.acceptedAt === null;
}

export function statusChangesFor(contact: ConnectionState & Pick<Contact, "status">): StatusChange[] {
  return allowedStatusChanges(contact.status).filter(
    (change) => change !== "Accepted" || awaitsConnectionAcceptance(contact),
  );
}

export function assertStatusChangeAllowed(from: ContactStatus, to: StatusChange): void {
  if (!allowedStatusChanges(from).includes(to)) {
    throw new Error(`A ${from} Contact cannot be marked ${to}.`);
  }
}

export function changedStatus(
  contact: ContactStatusRecord,
  status: Exclude<StatusChange, "Dismissed">,
  changedAt: string,
): ContactStatusRecord {
  return {
    status,
    statusChangedAt: changedAt,
    acceptedAt: status === "Accepted" ? changedAt : contact.acceptedAt,
    followUpReason: null,
  };
}

export function statusAfterSending(contact: ContactStatusRecord, sentAt: string): ContactStatusRecord {
  if (contact.status === "Accepted") {
    return { status: "Accepted", statusChangedAt: sentAt, acceptedAt: contact.acceptedAt, followUpReason: null };
  }
  assertStatusChangeAllowed(contact.status, "Contacted");
  return changedStatus(contact, "Contacted", sentAt);
}

export function followUpStatus(contact: ContactStatusRecord, reason: FollowUpReason): ContactStatusRecord {
  return {
    status: "Follow Up",
    statusChangedAt: contact.statusChangedAt,
    acceptedAt: contact.acceptedAt,
    followUpReason: reason,
  };
}

function followUpReasonWhileWaiting(contact: FollowUpCandidate): FollowUpReason | null {
  if (contact.status === "Accepted") return "No reply";
  if (contact.status !== "Contacted") return null;
  return awaitsConnectionAcceptance(contact) ? "Connection request not accepted" : "No reply";
}

function daysWaited(contact: Pick<Contact, "statusChangedAt">, now: Date): number {
  return (now.getTime() - new Date(contact.statusChangedAt).getTime()) / millisecondsPerDay;
}

export function wholeDaysSinceStatusChange(contact: Pick<Contact, "statusChangedAt">, now: Date): number {
  return Math.floor(daysWaited(contact, now));
}

export function dueFollowUpReason(contact: FollowUpCandidate, now: Date): FollowUpReason | null {
  const reason = followUpReasonWhileWaiting(contact);
  if (reason === null) return null;
  return daysWaited(contact, now) >= daysToWaitFor[reason] ? reason : null;
}
