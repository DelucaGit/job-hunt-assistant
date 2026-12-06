import { sharedAppCore } from "@/composition/shared-app-core";
import { EmptyDetail } from "../shared/empty-detail";
import { contactTabWithSlug } from "./contact-tabs";
import type { ContactTabSlug } from "./contact-tabs";

export function EmptyContactDetail({ slug }: { slug: ContactTabSlug }) {
  const tab = contactTabWithSlug(slug);
  const isTabEmpty = tab.contactsIn(sharedAppCore()).length === 0;

  return <EmptyDetail isListEmpty={isTabEmpty} emptyMessage={tab.emptyMessage} selectPrompt="Select a Contact" />;
}
