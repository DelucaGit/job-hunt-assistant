import { sharedAppCore } from "@/composition/shared-app-core";
import { contactSearchUrlOf } from "@/core";
import type { OrphanAd } from "@/core";
import { addedJobAdParam } from "../add-job-ad/landing";
import { MarkSeenOnLeave } from "./mark-seen-on-leave";
import { UnseenDot } from "../shared/unseen-dot";
import { markOrphanAdsSeen } from "./actions";
import { FocusOnArrival } from "./focus-on-arrival";

export const dynamic = "force-dynamic";

function orphanAdRowId(jobAdId: number): string {
  return `orphan-ad-${jobAdId}`;
}

function OrphanAdRow({ ad, isArrivedAt }: { ad: OrphanAd; isArrivedAt: boolean }) {
  const publishedDate = ad.publishedAt.slice(0, 10);

  return (
    <li
      id={orphanAdRowId(ad.id)}
      className={isArrivedAt ? "orphan-ad-row orphan-ad-row-arrived" : "orphan-ad-row"}
      tabIndex={isArrivedAt ? -1 : undefined}
    >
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

function OrphanAdList({
  orphanAds,
  arrivedAtJobAdId,
}: {
  orphanAds: OrphanAd[];
  arrivedAtJobAdId: number | null;
}) {
  if (orphanAds.length === 0) {
    return <p className="empty">No Orphan Ads yet. Press “Run now” to start a Daily Run.</p>;
  }

  const shownJobAdIds = orphanAds.map((ad) => ad.id);

  return (
    <>
      <ul className="orphan-ad-list">
        {orphanAds.map((ad) => (
          <OrphanAdRow key={ad.id} ad={ad} isArrivedAt={ad.id === arrivedAtJobAdId} />
        ))}
      </ul>
      {arrivedAtJobAdId !== null && <FocusOnArrival key={arrivedAtJobAdId} elementId={orphanAdRowId(arrivedAtJobAdId)} />}
      <MarkSeenOnLeave markSeen={markOrphanAdsSeen.bind(null, shownJobAdIds)} />
    </>
  );
}

function jobAdIdOf(value: string | string[] | undefined): number | null {
  const id = Number(value);
  return typeof value === "string" && Number.isInteger(id) ? id : null;
}

type OrphanAdsPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function OrphanAdsPage({ searchParams }: OrphanAdsPageProps) {
  const arrivedAtJobAdId = jobAdIdOf((await searchParams)[addedJobAdParam]);

  return (
    <section className="orphan-ads-page" aria-labelledby="orphan-ads-heading">
      <h1 id="orphan-ads-heading" className="tab-heading">
        Orphan Ads
      </h1>
      <OrphanAdList orphanAds={sharedAppCore().orphanAds()} arrivedAtJobAdId={arrivedAtJobAdId} />
    </section>
  );
}
