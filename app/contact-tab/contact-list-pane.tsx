import { ContactListLink } from "./contact-list-link";
import { contactDetailPath } from "./contact-tabs";
import type { ContactTab, ContactWithJobAds } from "./contact-tabs";

function ContactListRow({ contact, tab }: { contact: ContactWithJobAds; tab: ContactTab }) {
  return (
    <li>
      <ContactListLink href={contactDetailPath(tab.slug, contact.id)}>
        <span className="contact-list-name">{contact.name}</span>
        {contact.companyName && <span className="contact-list-company">{contact.companyName}</span>}
      </ContactListLink>
    </li>
  );
}

export function ContactListPane({ tab, contacts }: { tab: ContactTab; contacts: ContactWithJobAds[] }) {
  return (
    <nav className="contact-list-pane" aria-label={`${tab.label} Contacts`}>
      <h1 className="contact-list-heading">{tab.label}</h1>
      <ul className="contact-list">
        {contacts.map((contact) => (
          <ContactListRow key={contact.id} contact={contact} tab={tab} />
        ))}
      </ul>
    </nav>
  );
}
