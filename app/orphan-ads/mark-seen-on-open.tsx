"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { markOrphanAdSeen } from "./actions";

export function MarkSeenOnOpen({ jobAdId }: { jobAdId: number }) {
  const router = useRouter();

  useEffect(() => {
    void markOrphanAdSeen(jobAdId).then(() => router.refresh());
  }, [jobAdId, router]);

  return null;
}
