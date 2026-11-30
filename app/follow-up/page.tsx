import { sharedAppCore } from "@/composition/shared-app-core";
import { ContactRow } from "../contact-row";

export const dynamic = "force-dynamic";

export default function FollowUpPage() {
  const followUp = sharedAppCore().followUp();

  if (followUp.length === 0) {
    return <p className="empty">No Contacts need a Follow Up right now.</p>;
  }

  return (
    <ul className="list">
      {followUp.map((contact) => (
        <ContactRow key={contact.id} contact={contact} />
      ))}
    </ul>
  );
}
