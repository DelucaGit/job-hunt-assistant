import Link from "next/link";
import type { ContactTabName } from "@/core";
import { contactDetailPath, contactTabs } from "./contact-tabs";
import type { ContactTab, ContactTabSlug } from "./contact-tabs";

function contactTabNamed(name: ContactTabName): ContactTab {
  const tab = Object.values(contactTabs).find((candidate) => candidate.label === name);
  if (tab === undefined) throw new Error(`No Contact tab is named ${name}.`);
  return tab;
}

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

  const tabNow = contactTabNamed(currentTab);

  return (
    <p className="empty-contact-detail">
      This Contact is no longer in {contactTabs[slug].label}.{" "}
      <Link href={contactDetailPath(tabNow.slug, contactId)}>Open it in {tabNow.label}</Link>
    </p>
  );
}
