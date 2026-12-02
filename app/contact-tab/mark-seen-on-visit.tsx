"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { markContactSeen } from "../actions";

export function MarkSeenOnVisit({ contactId }: { contactId: number }) {
  const router = useRouter();

  useEffect(() => {
    void markContactSeen(contactId).then(() => router.refresh());
  }, [contactId, router]);

  return null;
}
