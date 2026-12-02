import type { ReactNode } from "react";
import { sharedAppCore } from "@/composition/shared-app-core";
import { ContactListPane } from "./contact-list-pane";
import { ContactTabPanes } from "./contact-tab-panes";
import { contactTabs } from "./contact-tabs";
import type { ContactTabSlug } from "./contact-tabs";

export function ContactTabLayout({ slug, children }: { slug: ContactTabSlug; children: ReactNode }) {
  const tab = contactTabs[slug];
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
