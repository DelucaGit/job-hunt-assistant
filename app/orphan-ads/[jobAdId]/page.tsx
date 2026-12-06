import { sharedAppCore } from "@/composition/shared-app-core";
import { BackToListLink } from "../../shared/back-to-list-link";
import { orphanAdsPath } from "../orphan-ad-paths";
import { MarkSeenOnOpen } from "../mark-seen-on-open";
import { OrphanAdReader } from "../orphan-ad-reader";

export const dynamic = "force-dynamic";

function OrphanAdContent({ jobAdId }: { jobAdId: string }) {
  const id = Number(jobAdId);
  const ad = Number.isInteger(id) ? sharedAppCore().orphanAd(id) : null;

  if (ad === null) {
    return (
      <p className="empty-detail">
        This Job Ad is not an Orphan Ad anymore. A Contact may have been found for it, or it was merged with another
        Job Ad or closed.
      </p>
    );
  }

  return (
    <>
      <OrphanAdReader key={ad.id} ad={ad} />
      {ad.isUnseen && <MarkSeenOnOpen key={`seen-${ad.id}`} jobAdId={ad.id} />}
    </>
  );
}

export default async function OrphanAdPage({ params }: { params: Promise<{ jobAdId: string }> }) {
  const { jobAdId } = await params;
  return (
    <>
      <BackToListLink href={orphanAdsPath} tabLabel="Orphan Ads" />
      <OrphanAdContent jobAdId={jobAdId} />
    </>
  );
}
