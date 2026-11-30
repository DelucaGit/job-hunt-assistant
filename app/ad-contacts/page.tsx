import { sharedAppCore } from "@/composition/shared-app-core";
import { ContactRow } from "../contact-row";

export const dynamic = "force-dynamic";

export default function AdContactsPage() {
  const adContacts = sharedAppCore().adContacts();

  if (adContacts.length === 0) {
    return <p className="empty">No Ad Contacts yet.</p>;
  }

  return (
    <ul className="list">
      {adContacts.map((contact) => (
        <ContactRow key={contact.id} contact={contact} />
      ))}
    </ul>
  );
}
