import type { ReactNode } from "react";
import { Mail, Phone } from "lucide-react";
import { LinkedInBadge } from "../shared/channel-icons";
import { UnseenDot } from "../shared/unseen-dot";
import { ContactListLink } from "./contact-list-link";
import { ContactStatusDot } from "./contact-status-dot";
import { ContactStatusFilter } from "./contact-status-filter";
import { StatusFilteredContactList } from "./status-filtered-contact-list";
import { contactDetailPath, contactTabPath } from "./contact-tabs";
import type { ContactTab, ContactWithJobAds } from "./contact-tabs";

function bestJobAdTitleOf(contact: ContactWithJobAds): string | null {
  return contact.jobAds[0]?.title ?? null;
}

function ChannelIcon({ label, children }: { label: string; children: ReactNode }) {
  return (
    <span className="contact-list-channel-icon" role="img" aria-label={label} title={label}>
      {children}
    </span>
  );
}

function ContactChannels({ contact }: { contact: ContactWithJobAds }) {
  return (
    <span className="contact-list-channel">
      {contact.linkedInUrl && (
        <ChannelIcon label="Has LinkedIn">
          <LinkedInBadge />
        </ChannelIcon>
      )}
      {contact.email && (
        <ChannelIcon label="Has email">
          <Mail size={16} aria-hidden="true" />
        </ChannelIcon>
      )}
      {contact.phone && (
        <ChannelIcon label="Has phone">
          <Phone size={16} aria-hidden="true" />
        </ChannelIcon>
      )}
    </span>
  );
}

function timeSinceLabel(days: number): string {
  if (days === 0) return "Today";
  if (days === 1) return "1 day ago";
  return `${days} days ago`;
}

function ContactListRow({ contact, tab }: { contact: ContactWithJobAds; tab: ContactTab }) {
  const bestJobAdTitle = bestJobAdTitleOf(contact);

  return (
    <ContactListLink href={contactDetailPath(tab.slug, contact.id)}>
      <span className="contact-list-marker">
        {contact.isUnseen && <UnseenDot />}
        {tab.showsStatusDots && <ContactStatusDot status={contact.status} />}
      </span>
      <span className="contact-list-summary">
        <span className="contact-list-first-line">
          <ContactChannels contact={contact} />
          <span className="contact-list-name">{contact.name}</span>
          {contact.companyName && <span className="contact-list-company">{contact.companyName}</span>}
        </span>
        {bestJobAdTitle && <span className="contact-list-job-ad">{bestJobAdTitle}</span>}
      </span>
      <span className="contact-list-trailing">
        {contact.daysSinceStatusChange !== undefined && timeSinceLabel(contact.daysSinceStatusChange)}
      </span>
      </ContactListLink>
  );
}

export function ContactListPane({ tab, contacts }: { tab: ContactTab; contacts: ContactWithJobAds[] }) {
  return (
    <nav className="contact-list-pane" aria-label={`${tab.label} Contacts`}>
      <h1 className="tab-heading">{tab.label}</h1>
      {tab.statusFilters.length > 0 && <ContactStatusFilter statusFilters={tab.statusFilters} />}
      <StatusFilteredContactList
        tabPath={contactTabPath(tab.slug)}
        statusFilters={tab.statusFilters}
        rows={contacts.map((contact) => ({
          contactId: contact.id,
          status: contact.status,
          row: <ContactListRow contact={contact} tab={tab} />,
        }))}
      />
    </nav>
  );
}
