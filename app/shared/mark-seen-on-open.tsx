"use client";

import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent } from "react";

// Marks the opened item seen once, when it mounts, then refreshes so its unseen dot goes away.
// markSeen is a server action bound to the item. A refresh hands over a new function for the same item,
// so it is read through an effect event rather than as a dependency; give each item its own key.
export function MarkSeenOnOpen({ markSeen }: { markSeen: () => Promise<void> }) {
  const router = useRouter();
  const markSeenThenRefresh = useEffectEvent(() => {
    void markSeen().then(() => router.refresh());
  });

  useEffect(() => {
    markSeenThenRefresh();
  }, []);

  return null;
}
