import { sharedAppCore } from "@/composition/shared-app-core";
import { contactTabs } from "./contact-tabs";
import type { ContactTabSlug } from "./contact-tabs";

export function EmptyContactDetail({ slug }: { slug: ContactTabSlug }) {
  const tab = contactTabs[slug];
  const isTabEmpty = tab.contactsIn(sharedAppCore()).length === 0;

  return <p className="empty-contact-detail">{isTabEmpty ? tab.emptyMessage : "Select a Contact"}</p>;
}
