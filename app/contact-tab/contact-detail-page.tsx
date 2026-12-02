import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { sharedAppCore } from "@/composition/shared-app-core";
import { ContactDetail } from "./contact-detail";
import { ContactElsewhere } from "./contact-elsewhere";
import { contactTabPath, contactTabs } from "./contact-tabs";
import { RefreshAfterSeen } from "./refresh-after-seen";
import type { ContactTabSlug } from "./contact-tabs";

function BackToList({ slug }: { slug: ContactTabSlug }) {
  return (
    <Link href={contactTabPath(slug)} className="contact-back-link">
      <ChevronLeft size={16} aria-hidden="true" />
      Back to {contactTabs[slug].label}
    </Link>
  );
}

function ContactDetailContent({ slug, contactId }: { slug: ContactTabSlug; contactId: string }) {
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

export function ContactDetailPage({ slug, contactId }: { slug: ContactTabSlug; contactId: string }) {
  return (
    <>
      <BackToList slug={slug} />
      <ContactDetailContent slug={slug} contactId={contactId} />
    </>
  );
}
