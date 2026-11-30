import { sharedAppCore } from "@/composition/shared-app-core";
import { allowedStatusChanges } from "@/core";
import type { Contact, ContactResearchFact, JobAd } from "@/core";
import { ContactActions } from "./contact-actions";
import { MessageDraftPanel } from "./message-draft-panel";

type ContactWithJobAds = Contact & { jobAds?: JobAd[] };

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

function canWriteEmailTo(contact: Contact): boolean {
  return contact.email !== null && allowedStatusChanges(contact.status).includes("Contacted");
}

function EmailDraft({ contact }: { contact: Contact }) {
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
      contactId={contact.id}
      initialDraft={initialDraft}
      initialPastedProfile={core.pastedProfile(contact.id)}
    />
  );
}

export function ContactRow({ contact }: { contact: ContactWithJobAds }) {
  return (
    <li className="item">
      <div>
        <h2>
          {contact.name} <span className="status">{contact.status}</span>
        </h2>
        <ContactDetails contact={contact} />
        {contact.jobAds && contact.jobAds.length > 0 && (
          <ul className="linked-ads">
            {contact.jobAds.map((ad) => (
              <LinkedJobAd key={ad.id} ad={ad} />
            ))}
          </ul>
        )}
        <ContactResearchList research={contact.research} />
        <OpenProfileLink contact={contact} />
      </div>
      <ContactActions
        contactId={contact.id}
        name={contact.name}
        statusChanges={allowedStatusChanges(contact.status)}
      />
      {canWriteEmailTo(contact) && <EmailDraft contact={contact} />}
    </li>
  );
}
