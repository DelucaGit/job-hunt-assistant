import { sharedAppCore } from "@/composition/shared-app-core";
import { EmptyDetail } from "../shared/empty-detail";
import { orphanAdsEmptyMessage } from "./orphan-ad-paths";

export const dynamic = "force-dynamic";

export default function OrphanAdsPage() {
  const isListEmpty = sharedAppCore().orphanAds().length === 0;

  return <EmptyDetail isListEmpty={isListEmpty} emptyMessage={orphanAdsEmptyMessage} selectPrompt="Select an Orphan Ad" />;
}
