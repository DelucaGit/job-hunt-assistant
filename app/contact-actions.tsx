import type { StatusChange } from "@/core";
import { changeContactStatus } from "./actions";
import type { ContactTabSlug } from "./contact-tab/contact-tabs";

const buttonLabels: Record<StatusChange, string> = {
  Contacted: "Mark Contacted",
  Accepted: "Accepted",
  Replied: "Mark Replied",
  Dismissed: "Dismiss",
};

export function ContactActions({
  tab,
  contactId,
  statusChanges,
}: {
  tab: ContactTabSlug;
  contactId: number;
  statusChanges: StatusChange[];
}) {
  return (
    <div className="actions contact-actions">
      {statusChanges.map((change) => (
        <form key={change} action={changeContactStatus.bind(null, tab, contactId, change)}>
          <button type="submit" className="action-button">
            {buttonLabels[change]}
          </button>
        </form>
      ))}
    </div>
  );
}
