import { sharedAppCore } from "@/composition/shared-app-core";
import { ContactDetail } from "./contact-detail";
import { ContactElsewhere } from "./contact-elsewhere";
import { contactTabs } from "./contact-tabs";
import { RefreshAfterSeen } from "./refresh-after-seen";
import type { ContactTabSlug } from "./contact-tabs";

export function ContactDetailPage({ slug, contactId }: { slug: ContactTabSlug; contactId: string }) {
  const core = sharedAppCore();
  const contact = contactTabs[slug].contactsIn(core).find((candidate) => String(candidate.id) === contactId);

  if (contact === undefined) {
    const id = Number(contactId);
    const currentTab = Number.isInteger(id) ? core.contactTabOf(id) : null;
    return <ContactElsewhere slug={slug} contactId={id} currentTab={currentTab} />;
  }

  core.markContactSeen(contact.id);

  return (
    <>
      <ContactDetail key={contact.id} contact={contact} tab={slug} />
      {contact.isNew && <RefreshAfterSeen key={`seen-${contact.id}`} />}
    </>
  );
}
