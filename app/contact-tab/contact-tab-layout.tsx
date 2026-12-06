import type { ReactNode } from "react";
import { sharedAppCore } from "@/composition/shared-app-core";
import { ListDetailPanes } from "../shared/list-detail-panes";
import { ContactListPane } from "./contact-list-pane";
import { contactTabWithSlug } from "./contact-tabs";
import type { ContactTabSlug } from "./contact-tabs";

export function ContactTabLayout({ slug, children }: { slug: ContactTabSlug; children: ReactNode }) {
  const tab = contactTabWithSlug(slug);
  const contacts = tab.contactsIn(sharedAppCore());

  return (
    <ListDetailPanes
      listLabel={`${tab.label} Contacts`}
      list={<ContactListPane tab={tab} contacts={contacts} />}
      detailLabel="Contact detail"
    >
      {children}
    </ListDetailPanes>
  );
}
