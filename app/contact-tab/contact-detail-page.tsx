import { sharedAppCore } from "@/composition/shared-app-core";
import { BackToListLink } from "./back-to-list-link";
import { ContactDetail } from "./contact-detail";
import { ContactElsewhere } from "./contact-elsewhere";
import { contactTabPath, contactTabWithSlug } from "./contact-tabs";
import { RefreshAfterSeen } from "./refresh-after-seen";
import type { ContactTabSlug } from "./contact-tabs";

function BackToList({ slug }: { slug: ContactTabSlug }) {
  return <BackToListLink href={contactTabPath(slug)} tabLabel={contactTabWithSlug(slug).label} />;
}

function ContactDetailContent({ slug, contactId }: { slug: ContactTabSlug; contactId: string }) {
  const core = sharedAppCore();
  const contact = contactTabWithSlug(slug).contactsIn(core).find((candidate) => String(candidate.id) === contactId);

  if (contact === undefined) {
    const id = Number(contactId);
    const currentTab = Number.isInteger(id) ? core.contactTabOf(id) : null;
    return <ContactElsewhere slug={slug} contactId={id} currentTab={currentTab} />;
  }

  core.markContactSeen(contact.id);

  return (
    <>
      <ContactDetail key={contact.id} contact={contact} tab={slug} />
      {contact.isUnseen && <RefreshAfterSeen key={`seen-${contact.id}`} />}
    </>
  );
}

export function ContactDetailPage({ slug, contactId }: { slug: ContactTabSlug; contactId: string }) {
  return (
    <>
      <BackToList slug={slug} />
      <ContactDetailContent slug={slug} contactId={contactId} />
    </>
  );
}
