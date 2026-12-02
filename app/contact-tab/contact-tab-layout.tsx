import type { ReactNode } from "react";
import { sharedAppCore } from "@/composition/shared-app-core";
import { ContactListPane } from "./contact-list-pane";
import { ContactTabPanes } from "./contact-tab-panes";
import { contactTabWithSlug } from "./contact-tabs";
import type { ContactTabSlug } from "./contact-tabs";

export function ContactTabLayout({ slug, children }: { slug: ContactTabSlug; children: ReactNode }) {
  const tab = contactTabWithSlug(slug);
  const contacts = tab.contactsIn(sharedAppCore());

  return (
    <ContactTabPanes>
      <ContactListPane tab={tab} contacts={contacts} />
      <section className="contact-detail-pane" aria-label="Contact detail">
        {children}
      </section>
    </ContactTabPanes>
  );
}
