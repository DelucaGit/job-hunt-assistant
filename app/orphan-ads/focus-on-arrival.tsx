"use client";

import { useEffect } from "react";

// Highlights and focuses the list row with this id (its row link, when it has one) and scrolls it into view.
export function FocusOnArrival({ elementId }: { elementId: string }) {
  useEffect(() => {
    const row = document.getElementById(elementId);
    const element = row?.querySelector<HTMLElement>("a") ?? row;
    if (!element) return;
    element.dataset.arrived = "";
    element.focus({ preventScroll: true });
    element.scrollIntoView({ block: "center" });
    return () => {
      delete element.dataset.arrived;
    };
  }, [elementId]);

  return null;
}
