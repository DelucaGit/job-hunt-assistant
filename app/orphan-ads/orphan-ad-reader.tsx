import { contactSearchUrlOf } from "@/core";
import type { OrphanAd } from "@/core";
import { dateOfMoment } from "../shared/date-of-moment";

function ExternalActionLink({ href, primary = false, children }: { href: string; primary?: boolean; children: string }) {
  const className = primary ? "action-button action-button-primary orphan-ad-action" : "action-button orphan-ad-action";
  return (
    <a className={className} href={href} target="_blank" rel="noreferrer">
      {children}
    </a>
  );
}

function experienceFactOf(requiresExperience: boolean | null): string | null {
  if (requiresExperience === null) return null;
  return requiresExperience ? "Requires experience" : "No experience required";
}

function OrphanAdFacts({ ad }: { ad: OrphanAd }) {
  const publishedDate = dateOfMoment(ad.publishedAt);
  const closingDate = ad.closesAt === null ? null : dateOfMoment(ad.closesAt);
  const experienceFact = experienceFactOf(ad.requiresExperience);

  return (
    <dl className="orphan-ad-facts">
      <div>
        <dt>Published</dt>
        <dd>
          <time dateTime={publishedDate}>{publishedDate}</time>
        </dd>
      </div>
      {closingDate && (
        <div>
          <dt>Closes</dt>
          <dd>
            <time dateTime={closingDate}>{closingDate}</time>
          </dd>
        </div>
      )}
      {ad.remote && (
        <div>
          <dt>Remote</dt>
          <dd>Yes</dd>
        </div>
      )}
      {experienceFact && (
        <div>
          <dt>Experience</dt>
          <dd>{experienceFact}</dd>
        </div>
      )}
    </dl>
  );
}

function OrphanAdText({ description }: { description: string | null }) {
  if (description === null || description.trim() === "") {
    return (
      <p className="orphan-ad-no-text">
        The app has no stored text for this ad. Use “View original ad” to read it where it was published.
      </p>
    );
  }
  // Rendered as a text node with pre-wrap, so line breaks and paragraphs stay and nothing in it runs as HTML.
  return <div className="orphan-ad-text">{description}</div>;
}

// The detail pane for an Orphan Ad: its facts, its stored text, and the ways out to the web.
export function OrphanAdReader({ ad }: { ad: OrphanAd }) {
  const headingId = `orphan-ad-${ad.id}-title`;

  return (
    <article className="item orphan-ad-reader opened-item" tabIndex={-1} aria-labelledby={headingId}>
      <header className="orphan-ad-reader-header">
        <div className="orphan-ad-reader-heading">
          <h2 id={headingId}>{ad.title}</h2>
          <p className="meta orphan-ad-employer">
            {[ad.employerName, ad.location].filter((part) => part).join(" · ")}
          </p>
        </div>
        <div className="orphan-ad-reader-actions">
          <ExternalActionLink href={ad.applyUrl} primary>
            Apply
          </ExternalActionLink>
          <ExternalActionLink href={ad.adUrl}>View original ad</ExternalActionLink>
          <ExternalActionLink href={contactSearchUrlOf(ad)}>Find contact</ExternalActionLink>
        </div>
      </header>
      <div className="orphan-ad-reader-body">
        <OrphanAdFacts ad={ad} />
        <OrphanAdText description={ad.description} />
      </div>
    </article>
  );
}
