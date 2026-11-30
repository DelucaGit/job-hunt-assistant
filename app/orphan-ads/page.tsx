import { sharedAppCore } from "@/composition/shared-app-core";
import { contactSearchUrlOf } from "@/core";
import type { OrphanAd } from "@/core";

export const dynamic = "force-dynamic";

function OrphanAdRow({ ad }: { ad: OrphanAd }) {
  return (
    <li className="item">
      <div>
        <h2>{ad.title}</h2>
        <p className="meta">
          {ad.employerName}
          {ad.location && ` · ${ad.location}`} · published {ad.publishedAt.slice(0, 10)}
        </p>
      </div>
      <div className="actions">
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

export default function OrphanAdsPage() {
  const orphanAds = sharedAppCore().orphanAds();

  if (orphanAds.length === 0) {
    return <p className="empty">No Orphan Ads yet. Press “Run now” to start a Daily Run.</p>;
  }

  return (
    <ul className="list">
      {orphanAds.map((ad) => (
        <OrphanAdRow key={ad.id} ad={ad} />
      ))}
    </ul>
  );
}
