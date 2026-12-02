import { ContactListLink } from "./contact-list-link";
import { ContactStatusDot } from "./contact-status-dot";
import { KeyboardNavigableContactList } from "./keyboard-navigable-contact-list";
import { contactDetailPath, contactTabPath } from "./contact-tabs";
import type { ContactTab, ContactWithJobAds } from "./contact-tabs";

function bestJobAdTitleOf(contact: ContactWithJobAds): string | null {
  return contact.jobAds?.[0]?.title ?? null;
}

function ContactListRow({ contact, tab }: { contact: ContactWithJobAds; tab: ContactTab }) {
  const bestJobAdTitle = bestJobAdTitleOf(contact);

  return (
    <li>
      <ContactListLink href={contactDetailPath(tab.slug, contact.id)}>
        <span className="contact-list-marker">
          {tab.showsStatusDots && <ContactStatusDot status={contact.status} />}
        </span>
        <span className="contact-list-summary">
          <span className="contact-list-first-line">
            <span className="contact-list-channel" />
            <span className="contact-list-name">{contact.name}</span>
            {contact.companyName && <span className="contact-list-company">{contact.companyName}</span>}
          </span>
          {bestJobAdTitle && <span className="contact-list-job-ad">{bestJobAdTitle}</span>}
        </span>
        <span className="contact-list-trailing" />
      </ContactListLink>
    </li>
  );
}

export function ContactListPane({ tab, contacts }: { tab: ContactTab; contacts: ContactWithJobAds[] }) {
  return (
    <nav className="contact-list-pane" aria-label={`${tab.label} Contacts`}>
      <h1 className="contact-list-heading">{tab.label}</h1>
      <KeyboardNavigableContactList tabPath={contactTabPath(tab.slug)}>
        {contacts.map((contact) => (
          <ContactListRow key={contact.id} contact={contact} tab={tab} />
        ))}
      </KeyboardNavigableContactList>
    </nav>
  );
}
