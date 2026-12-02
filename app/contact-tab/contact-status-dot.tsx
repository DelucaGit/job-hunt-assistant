import type { ContactStatus } from "@/core";

const statusDotModifiers: Record<ContactStatus, string> = {
  New: "new",
  "Follow Up": "follow-up",
  Contacted: "contacted",
  Accepted: "accepted",
  Replied: "replied",
  Dismissed: "dismissed",
};

export function ContactStatusDot({ status }: { status: ContactStatus }) {
  return (
    <span className={`contact-status-dot contact-status-dot-${statusDotModifiers[status]}`}>
      <span className="visually-hidden">{status}</span>
    </span>
  );
}
