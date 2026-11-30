import { sharedAppCore } from "@/composition/shared-app-core";
import type { AdContact, ContactResearchFact, JobAd } from "@/core";

export const dynamic = "force-dynamic";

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

function ContactDetails({ contact }: { contact: AdContact }) {
  return (
    <p className="meta">
      {contact.title ?? "No title given"}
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

function linkedInPeopleSearchUrl(contact: AdContact): string {
  const employerName = contact.jobAds[0]?.employerName ?? "";
  const keywords = `${contact.name} ${employerName}`.trim();
  return `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(keywords)}`;
}

function OpenProfileLink({ contact }: { contact: AdContact }) {
  return (
    <a href={contact.linkedInUrl ?? linkedInPeopleSearchUrl(contact)} target="_blank" rel="noreferrer">
      {contact.linkedInUrl ? "Open profile" : "Find profile"}
    </a>
  );
}

function AdContactRow({ contact }: { contact: AdContact }) {
  return (
    <li className="item">
      <div>
        <h2>
          {contact.name} <span className="status">{contact.status}</span>
        </h2>
        <ContactDetails contact={contact} />
        <ul className="linked-ads">
          {contact.jobAds.map((ad) => (
            <LinkedJobAd key={ad.id} ad={ad} />
          ))}
        </ul>
        <ContactResearchList research={contact.research} />
      </div>
      <div className="actions">
        <OpenProfileLink contact={contact} />
      </div>
    </li>
  );
}

export default function AdContactsPage() {
  const adContacts = sharedAppCore().adContacts();

  if (adContacts.length === 0) {
    return <p className="empty">No Ad Contacts yet.</p>;
  }

  return (
    <ul className="list">
      {adContacts.map((contact) => (
        <AdContactRow key={contact.id} contact={contact} />
      ))}
    </ul>
  );
}
