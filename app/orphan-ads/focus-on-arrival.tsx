"use client";

import { useEffect } from "react";

export function FocusOnArrival({ elementId }: { elementId: string }) {
  useEffect(() => {
    const element = document.getElementById(elementId);
    element?.focus({ preventScroll: true });
    element?.scrollIntoView({ block: "center" });
  }, [elementId]);

  return null;
}
