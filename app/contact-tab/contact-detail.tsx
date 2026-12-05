import { Mail, Phone } from "lucide-react";
import { sharedAppCore } from "@/composition/shared-app-core";
import { draftChannelFor, statusChangesFor } from "@/core";
import type { Contact, ContactResearchFact, FollowUpReason, JobAd, SentMessage } from "@/core";
import { LinkedInBadge } from "../shared/channel-icons";
import { EmailComposeProvider } from "../message-draft/email-compose";
import { ContactActions } from "./contact-actions";
import { ContactByEmailButton } from "./contact-by-email-button";
import { ContactOverflowMenu } from "./contact-overflow-menu";
import { EmailAddressForm } from "./email-address-form";
import { MessageDraftPanel } from "../message-draft/message-draft-panel";
import type { ContactTabSlug, ContactWithJobAds } from "./contact-tabs";

function LinkedJobAd({ ad }: { ad: JobAd }) {
  return (
    <li>
      <a href={ad.adUrl} target="_blank" rel="noreferrer">
        {ad.title}
      </a>
      <span className="meta">
        {" "}
        · {ad.employerName}
        {ad.location && ` · ${ad.location}`}
      </span>
    </li>
  );
}

function ContactIdentity({ contact }: { contact: Contact }) {
  const identity = [contact.title, contact.companyName].filter((part) => part).join(" · ");
  return <p className="meta contact-identity">{identity || "No title given"}</p>;
}

function linkedInPeopleSearchUrl(contact: Contact): string {
  const keywords = `${contact.name} ${contact.companyName}`.trim();
  return `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(keywords)}`;
}

function LinkedInLink({ contact }: { contact: Contact }) {
  if (contact.linkedInUrl) {
    return (
      <a
        className="contact-icon-link"
        href={contact.linkedInUrl}
        target="_blank"
        rel="noreferrer"
        aria-label="LinkedIn profile"
        title="LinkedIn profile"
      >
        <LinkedInBadge />
      </a>
    );
  }
  return (
    <a
      className="contact-icon-link contact-icon-link-labelled"
      href={linkedInPeopleSearchUrl(contact)}
      target="_blank"
      rel="noreferrer"
    >
      <LinkedInBadge />
      Find profile
    </a>
  );
}

function ContactIconLinks({ contact }: { contact: Contact }) {
  return (
    <div className="contact-icon-links">
      <LinkedInLink contact={contact} />
      {contact.email && (
        <a
          className="contact-icon-link"
          href={`mailto:${contact.email}`}
          aria-label={`Email ${contact.email}`}
          title={contact.email}
        >
          <Mail size={16} aria-hidden="true" />
        </a>
      )}
      {contact.phone && (
        <a
          className="contact-icon-link"
          href={`tel:${contact.phone}`}
          aria-label={`Call ${contact.phone}`}
          title={contact.phone}
        >
          <Phone size={16} aria-hidden="true" />
        </a>
      )}
    </div>
  );
}

function ContactDetailHeader({ contact, tab }: { contact: Contact; tab: ContactTabSlug }) {
  const canContactByEmail = sharedAppCore().canContactByEmail(contact);
  return (
    <header className="contact-detail-header">
      <div className="contact-detail-heading">
        <h2 id={`contact-${contact.id}-name`}>
          {contact.name} <span className="status">{contact.status}</span>
        </h2>
        <ContactIdentity contact={contact} />
        <ContactIconLinks contact={contact} />
      </div>
      <div className="contact-detail-header-actions">
        {canContactByEmail && <ContactByEmailButton name={contact.name} />}
        <ContactActions tab={tab} contactId={contact.id} statusChanges={statusChangesFor(contact)} />
        <ContactOverflowMenu tab={tab} contactId={contact.id} name={contact.name} />
      </div>
    </header>
  );
}

function ContactResearchList({ research }: { research: ContactResearchFact[] }) {
  if (research.length === 0) return null;
  return (
    <ul className="research">
      {research.map((item, index) => (
        <li key={index}>
          {item.fact}{" "}
          <a className="source" href={item.sourceUrl} target="_blank" rel="noreferrer">
            source
          </a>
        </li>
      ))}
    </ul>
  );
}

const followUpSuggestions: Record<FollowUpReason, string> = {
  "No reply": "No reply seven days after your last message. Time for a follow-up.",
  "Connection request not accepted":
    "Your connection request has not been accepted after fourteen days. Find an email address or dismiss.",
};

function FollowUpSuggestion({ reason }: { reason: FollowUpReason | null }) {
  if (reason === null) return null;
  return (
    <p className="follow-up-suggestion">
      <strong>{reason}.</strong> {followUpSuggestions[reason]}
    </p>
  );
}

function AboutThisPerson({ contact }: { contact: ContactWithJobAds }) {
  const { jobAds } = contact;
  const needsEmailAddress = contact.email === null;
  if (jobAds.length === 0 && contact.research.length === 0 && !needsEmailAddress) return null;
  const headingId = `contact-${contact.id}-about`;
  return (
    <section className="about-this-person" aria-labelledby={headingId}>
      <h3 id={headingId}>About this person</h3>
      {jobAds.length > 0 && (
        <ul className="linked-ads">
          {jobAds.map((ad) => (
            <LinkedJobAd key={ad.id} ad={ad} />
          ))}
        </ul>
      )}
      <ContactResearchList research={contact.research} />
      {needsEmailAddress && <EmailAddressForm contactId={contact.id} />}
    </section>
  );
}

const sentDateFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });

function SentMessageItem({ message }: { message: SentMessage }) {
  return (
    <li>
      <details>
        <summary>
          <time dateTime={message.sentAt}>{sentDateFormat.format(new Date(message.sentAt))}</time>
          <span className="meta"> · {message.channel}</span>
        </summary>
        {message.subject && <p className="sent-message-subject">{message.subject}</p>}
        <p className="sent-message-body">{message.body}</p>
      </details>
    </li>
  );
}

function SentMessages({ contactId, messages }: { contactId: number; messages: SentMessage[] }) {
  if (messages.length === 0) return null;
  const headingId = `contact-${contactId}-sent-messages`;
  return (
    <section className="sent-messages" aria-labelledby={headingId}>
      <h3 id={headingId}>Sent Messages</h3>
      <ul>
        {messages.map((message) => (
          <SentMessageItem key={message.id} message={message} />
        ))}
      </ul>
    </section>
  );
}

function ContactMessage({ contact, tab }: { contact: ContactWithJobAds; tab: ContactTabSlug }) {
  const core = sharedAppCore();
  const contextSections = (
    <>
      <AboutThisPerson contact={contact} />
      <SentMessages contactId={contact.id} messages={core.sentMessages(contact.id)} />
    </>
  );
  const channel = draftChannelFor(contact);
  if (channel === null) return contextSections;
  const draft = core.messageDraft(contact.id);
  const initialDraft = draft && {
    subject: draft.subject,
    body: draft.body,
    channel: draft.channel,
    language: draft.language,
  };
  return (
    <MessageDraftPanel
      key={channel}
      tab={tab}
      contactId={contact.id}
      channel={channel}
      initialDraft={initialDraft}
      initialPastedProfile={core.pastedProfile(contact.id)}
      emailRecipient={core.emailSendingAvailable() ? contact.email : null}
      contextSections={contextSections}
    />
  );
}

export function ContactDetail({ contact, tab }: { contact: ContactWithJobAds; tab: ContactTabSlug }) {
  return (
    <article className="item contact-detail" tabIndex={-1} aria-labelledby={`contact-${contact.id}-name`}>
      <EmailComposeProvider>
        <ContactDetailHeader contact={contact} tab={tab} />
        <div className="contact-detail-body">
          {contact.status === "Follow Up" && <FollowUpSuggestion reason={contact.followUpReason} />}
          <ContactMessage contact={contact} tab={tab} />
        </div>
      </EmailComposeProvider>
    </article>
  );
}
