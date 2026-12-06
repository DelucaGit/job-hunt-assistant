import { sharedAppCore } from "@/composition/shared-app-core";
import { addedJobAdParam } from "../add-job-ad/landing";
import { EmptyDetail } from "../shared/empty-detail";
import { FocusOnArrival } from "./focus-on-arrival";
import { orphanAdRowId } from "./orphan-ad-list-pane";
import { orphanAdsEmptyMessage } from "./orphan-ad-paths";

export const dynamic = "force-dynamic";

function jobAdIdOf(value: string | string[] | undefined): number | null {
  const id = Number(value);
  return typeof value === "string" && Number.isInteger(id) ? id : null;
}

type OrphanAdsPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function OrphanAdsPage({ searchParams }: OrphanAdsPageProps) {
  const arrivedAtJobAdId = jobAdIdOf((await searchParams)[addedJobAdParam]);
  const isListEmpty = sharedAppCore().orphanAds().length === 0;

  return (
    <>
      <EmptyDetail isListEmpty={isListEmpty} emptyMessage={orphanAdsEmptyMessage} itemName="Job Ad" />
      {arrivedAtJobAdId !== null && (
        <FocusOnArrival key={arrivedAtJobAdId} elementId={orphanAdRowId(arrivedAtJobAdId)} />
      )}
    </>
  );
}
