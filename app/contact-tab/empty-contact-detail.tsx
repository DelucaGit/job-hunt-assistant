import { sharedAppCore } from "@/composition/shared-app-core";
import { contactTabWithSlug } from "./contact-tabs";
import type { ContactTabSlug } from "./contact-tabs";

export function EmptyContactDetail({ slug }: { slug: ContactTabSlug }) {
  const tab = contactTabWithSlug(slug);
  const isTabEmpty = tab.contactsIn(sharedAppCore()).length === 0;

  if (isTabEmpty) return <p className="empty-contact-detail">{tab.emptyMessage}</p>;

  return (
    <div className="empty-contact-detail">
      <p>Select a Contact</p>
      <p className="keyboard-hint">
        Use <kbd>↑</kbd> <kbd>↓</kbd> to move and <kbd>Enter</kbd> to open. <kbd>Esc</kbd> closes it.
      </p>
    </div>
  );
}
