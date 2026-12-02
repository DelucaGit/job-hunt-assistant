import { sharedAppCore } from "@/composition/shared-app-core";
import { draftChannelFor, statusChangesFor } from "@/core";
import type { Contact, ContactResearchFact, FollowUpReason, JobAd } from "@/core";
import { ContactActions } from "../contact-actions";
import { EmailAddressForm } from "../email-address-form";
import { MessageDraftPanel } from "../message-draft-panel";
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

function ContactDetails({ contact }: { contact: Contact }) {
  return (
    <p className="meta">
      {contact.title ?? "No title given"}
      {contact.companyName && ` · ${contact.companyName}`}
      {contact.email && (
        <>
          {" · "}
          <a href={`mailto:${contact.email}`}>{contact.email}</a>
        </>
      )}
      {contact.phone && (
        <>
          {" · "}
          <a href={`tel:${contact.phone}`}>{contact.phone}</a>
        </>
      )}
    </p>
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

function linkedInPeopleSearchUrl(contact: Contact): string {
  const keywords = `${contact.name} ${contact.companyName}`.trim();
  return `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(keywords)}`;
}

function OpenProfileLink({ contact }: { contact: Contact }) {
  return (
    <a
      className="profile-link"
      href={contact.linkedInUrl ?? linkedInPeopleSearchUrl(contact)}
      target="_blank"
      rel="noreferrer"
    >
      {contact.linkedInUrl ? "Open profile" : "Find profile"}
    </a>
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

function ContactMessageDraft({ contact, tab }: { contact: Contact; tab: ContactTabSlug }) {
  const channel = draftChannelFor(contact);
  if (channel === null) return null;
  const core = sharedAppCore();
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
    />
  );
}

export function ContactDetail({ contact, tab }: { contact: ContactWithJobAds; tab: ContactTabSlug }) {
  return (
    <article className="item contact-detail" aria-labelledby={`contact-${contact.id}-name`}>
      <div>
        <h2 id={`contact-${contact.id}-name`}>
          {contact.name} <span className="status">{contact.status}</span>
        </h2>
        <ContactDetails contact={contact} />
        {contact.status === "Follow Up" && <FollowUpSuggestion reason={contact.followUpReason} />}
        {contact.jobAds && contact.jobAds.length > 0 && (
          <ul className="linked-ads">
            {contact.jobAds.map((ad) => (
              <LinkedJobAd key={ad.id} ad={ad} />
            ))}
          </ul>
        )}
        <ContactResearchList research={contact.research} />
        <OpenProfileLink contact={contact} />
        {contact.email === null && <EmailAddressForm contactId={contact.id} />}
      </div>
      <ContactActions
        tab={tab}
        contactId={contact.id}
        name={contact.name}
        statusChanges={statusChangesFor(contact)}
      />
      <ContactMessageDraft contact={contact} tab={tab} />
    </article>
  );
}
