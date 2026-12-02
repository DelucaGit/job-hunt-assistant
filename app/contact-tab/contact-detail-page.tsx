import { notFound } from "next/navigation";
import { sharedAppCore } from "@/composition/shared-app-core";
import { ContactDetail } from "./contact-detail";
import { contactTabs } from "./contact-tabs";
import type { ContactTabSlug } from "./contact-tabs";

export function ContactDetailPage({ slug, contactId }: { slug: ContactTabSlug; contactId: string }) {
  const contact = contactTabs[slug]
    .contactsIn(sharedAppCore())
    .find((candidate) => String(candidate.id) === contactId);

  if (contact === undefined) notFound();

  return <ContactDetail key={contact.id} contact={contact} tab={slug} />;
}
