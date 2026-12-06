import { sharedAppCore } from "@/composition/shared-app-core";
import { EmptyDetail } from "../shared/empty-detail";

export const dynamic = "force-dynamic";

const orphanAdsEmptyMessage = "No Orphan Ads yet. Press “Run now” to start a Daily Run.";

export default function OrphanAdsPage() {
  const isListEmpty = sharedAppCore().orphanAds().length === 0;

  return (
    <EmptyDetail isListEmpty={isListEmpty} emptyMessage={orphanAdsEmptyMessage} selectPrompt="Select an Orphan Ad" />
  );
}
