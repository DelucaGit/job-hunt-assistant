import { sharedAppCore } from "@/composition/shared-app-core";
import { markContactSeen } from "../actions";
import { BackToListLink } from "../shared/back-to-list-link";
import { MarkSeenOnOpen } from "../shared/mark-seen-on-open";
import { ContactDetail } from "./contact-detail";
import { ContactElsewhere } from "./contact-elsewhere";
import { contactTabPath, contactTabWithSlug } from "./contact-tabs";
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

  return (
    <>
      <ContactDetail key={contact.id} contact={contact} tab={slug} />
      {contact.isUnseen && (
        <MarkSeenOnOpen key={`seen-${contact.id}`} markSeen={markContactSeen.bind(null, contact.id)} />
      )}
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
