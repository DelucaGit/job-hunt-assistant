import type { OrphanAd } from "@/core";
import { KeyboardNavigableList } from "../shared/keyboard-navigable-list";
import { ListRowLink } from "../shared/list-row-link";
import { dateOfMoment } from "../shared/date-of-moment";
import { UnseenDot } from "../shared/unseen-dot";
import { orphanAdPath, orphanAdsPath } from "./orphan-ad-paths";

function OrphanAdListRow({ ad }: { ad: OrphanAd }) {
  const publishedDate = dateOfMoment(ad.publishedAt);

  return (
    <ListRowLink href={orphanAdPath(ad.id)}>
      <span className="orphan-ad-marker">{ad.isUnseen && <UnseenDot />}</span>
      <span className="orphan-ad-summary">
        <span className="orphan-ad-title">{ad.title}</span>
        <span className="orphan-ad-meta">
          <span>{ad.employerName}</span>
          {ad.location && <span>{ad.location}</span>}
        </span>
      </span>
      <time className="orphan-ad-trailing" dateTime={publishedDate}>
        {publishedDate}
      </time>
    </ListRowLink>
  );
}

export function OrphanAdListPane({ orphanAds }: { orphanAds: OrphanAd[] }) {
  return (
    <>
      <h1 className="tab-heading">Orphan Ads</h1>
      <KeyboardNavigableList tabPath={orphanAdsPath}>
        {orphanAds.map((ad) => (
          <li key={ad.id}>
            <OrphanAdListRow ad={ad} />
          </li>
        ))}
      </KeyboardNavigableList>
    </>
  );
}
