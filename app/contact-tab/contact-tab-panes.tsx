"use client";

import { useSelectedLayoutSegment } from "next/navigation";
import type { ReactNode } from "react";

export function ContactTabPanes({ children }: { children: ReactNode }) {
  const selectedContactId = useSelectedLayoutSegment();
  const shownPane = selectedContactId === null ? "list" : "detail";

  return (
    <div className="contact-tab" data-shown-pane={shownPane}>
      {children}
    </div>
  );
}
