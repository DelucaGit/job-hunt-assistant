"use client";

import { useSelectedLayoutSegment } from "next/navigation";
import type { ReactNode } from "react";

// A tab with a list pane and a detail pane, used from the tab's layout.tsx. The tab's page.tsx fills the
// detail pane when nothing is selected, and a route segment below it (such as [contactId]) fills it with
// the selected item. On a narrow window only one pane shows: the list until an item is selected, then the detail.
export function ListDetailPanes({
  listLabel,
  list,
  detailLabel,
  children,
}: {
  listLabel: string;
  list: ReactNode;
  detailLabel: string;
  children: ReactNode;
}) {
  const selectedItemId = useSelectedLayoutSegment();
  const shownPane = selectedItemId === null ? "list" : "detail";

  return (
    <div className="list-detail" data-shown-pane={shownPane}>
      <nav className="list-pane" aria-label={listLabel}>
        {list}
      </nav>
      <section className="detail-pane" aria-label={detailLabel}>
        {children}
      </section>
    </div>
  );
}
