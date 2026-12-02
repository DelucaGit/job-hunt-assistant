import { sharedAppCore } from "@/composition/shared-app-core";
import { contactSearchUrlOf } from "@/core";
import type { OrphanAd } from "@/core";
import { MarkSeenOnLeave } from "../mark-seen-on-leave";
import { UnseenDot } from "../unseen-dot";
import { markOrphanAdsSeen } from "./actions";

export const dynamic = "force-dynamic";

function OrphanAdRow({ ad }: { ad: OrphanAd }) {
  const publishedDate = ad.publishedAt.slice(0, 10);

  return (
    <li className="orphan-ad-row">
      <span className="orphan-ad-marker">{ad.isUnseen && <UnseenDot />}</span>
      <div className="orphan-ad-summary">
        <h2 className="orphan-ad-title">{ad.title}</h2>
        <p className="orphan-ad-meta">
          <span>{ad.employerName}</span>
          {ad.location && <span>{ad.location}</span>}
          <span>
            Published <time dateTime={publishedDate}>{publishedDate}</time>
          </span>
        </p>
      </div>
      <div className="orphan-ad-links">
        <a href={ad.adUrl} target="_blank" rel="noreferrer">
          View ad
        </a>
        <a href={ad.applyUrl} target="_blank" rel="noreferrer">
          Apply
        </a>
        <a href={contactSearchUrlOf(ad)} target="_blank" rel="noreferrer">
          Find contact
        </a>
      </div>
    </li>
  );
}

function OrphanAdList({ orphanAds }: { orphanAds: OrphanAd[] }) {
  if (orphanAds.length === 0) {
    return <p className="empty">No Orphan Ads yet. Press “Run now” to start a Daily Run.</p>;
  }

  const shownJobAdIds = orphanAds.map((ad) => ad.id);

  return (
    <>
      <ul className="orphan-ad-list">
        {orphanAds.map((ad) => (
          <OrphanAdRow key={ad.id} ad={ad} />
        ))}
      </ul>
      <MarkSeenOnLeave markSeen={markOrphanAdsSeen.bind(null, shownJobAdIds)} />
    </>
  );
}

export default function OrphanAdsPage() {
  return (
    <section className="orphan-ads-page" aria-labelledby="orphan-ads-heading">
      <h1 id="orphan-ads-heading" className="tab-heading">
        Orphan Ads
      </h1>
      <OrphanAdList orphanAds={sharedAppCore().orphanAds()} />
    </section>
  );
}
