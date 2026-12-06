import type { OrphanAd } from "@/core";
import { KeyboardNavigableList } from "../shared/keyboard-navigable-list";
import { ListRowLink } from "../shared/list-row-link";
import { UnseenDot } from "../shared/unseen-dot";
import { markOrphanAdsSeen } from "./actions";
import { MarkSeenOnLeave } from "./mark-seen-on-leave";
import { orphanAdPath, orphanAdsPath } from "./orphan-ad-paths";

export function orphanAdRowId(jobAdId: number): string {
  return `orphan-ad-${jobAdId}`;
}

function OrphanAdListRow({ ad }: { ad: OrphanAd }) {
  const publishedDate = ad.publishedAt.slice(0, 10);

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
  const shownJobAdIds = orphanAds.map((ad) => ad.id);

  return (
    <>
      <h1 className="tab-heading">Orphan Ads</h1>
      <KeyboardNavigableList tabPath={orphanAdsPath}>
        {orphanAds.map((ad) => (
          <li key={ad.id} id={orphanAdRowId(ad.id)}>
            <OrphanAdListRow ad={ad} />
          </li>
        ))}
      </KeyboardNavigableList>
      <MarkSeenOnLeave markSeen={markOrphanAdsSeen.bind(null, shownJobAdIds)} />
    </>
  );
}
