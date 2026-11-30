import { sharedAppCore } from "@/composition/shared-app-core";
import { ContactRow } from "../contact-row";

export const dynamic = "force-dynamic";

export default function HistoryPage() {
  const history = sharedAppCore().contactHistory();

  if (history.length === 0) {
    return <p className="empty">No Contacted, Accepted or Replied Contacts yet.</p>;
  }

  return (
    <ul className="list">
      {history.map((contact) => (
        <ContactRow key={contact.id} contact={contact} />
      ))}
    </ul>
  );
}
