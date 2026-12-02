import Link from "next/link";
import type { ContactTabName } from "@/core";
import { contactDetailPath, contactTabNamed, contactTabWithSlug } from "./contact-tabs";
import type { ContactTabSlug } from "./contact-tabs";

export function ContactElsewhere({
  slug,
  contactId,
  currentTab,
}: {
  slug: ContactTabSlug;
  contactId: number;
  currentTab: ContactTabName | null;
}) {
  if (currentTab === null) {
    return <p className="empty-contact-detail">This Contact was not found.</p>;
  }

  return (
    <p className="empty-contact-detail">
      This Contact is no longer in {contactTabWithSlug(slug).label}.{" "}
      <Link href={contactDetailPath(contactTabNamed(currentTab).slug, contactId)}>Open it in {currentTab}</Link>
    </p>
  );
}
