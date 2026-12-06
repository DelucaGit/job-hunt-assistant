import type { ReactNode } from "react";
import { sharedAppCore } from "@/composition/shared-app-core";
import { ListDetailPanes } from "../shared/list-detail-panes";
import { OrphanAdListPane } from "./orphan-ad-list-pane";

export const dynamic = "force-dynamic";

export default function OrphanAdsLayout({ children }: { children: ReactNode }) {
  return (
    <ListDetailPanes
      listLabel="Orphan Ads"
      list={<OrphanAdListPane orphanAds={sharedAppCore().orphanAds()} />}
      detailLabel="Orphan Ad detail"
    >
      {children}
    </ListDetailPanes>
  );
}
