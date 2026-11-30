import { sharedAppCore } from "@/composition/shared-app-core";
import { ContactRow } from "../contact-row";

export const dynamic = "force-dynamic";

export default function ColdContactsPage() {
  const coldContacts = sharedAppCore().coldContacts();

  if (coldContacts.length === 0) {
    return <p className="empty">No Cold Contacts yet.</p>;
  }

  return (
    <ul className="list">
      {coldContacts.map((contact) => (
        <ContactRow key={contact.id} contact={contact} />
      ))}
    </ul>
  );
}
