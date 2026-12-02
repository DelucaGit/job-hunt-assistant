"use client";

import { useEffect, useRef } from "react";

export function MarkSeenOnLeave({ markSeen }: { markSeen: () => Promise<void> }) {
  const pendingLeave = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (pendingLeave.current !== null) clearTimeout(pendingLeave.current);
    pendingLeave.current = null;

    function markSeenNow() {
      void markSeen();
    }

    window.addEventListener("pagehide", markSeenNow);
    return () => {
      window.removeEventListener("pagehide", markSeenNow);
      pendingLeave.current = setTimeout(markSeenNow, 0);
    };
  }, [markSeen]);

  return null;
}
