"use client";

import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { useCurrentQuery } from "./use-current-query";

export function BackToListLink({ href, tabLabel }: { href: string; tabLabel: string }) {
  const query = useCurrentQuery();

  return (
    <Link href={`${href}${query}`} className="back-to-list-link">
      <ChevronLeft size={16} aria-hidden="true" />
      Back to {tabLabel}
    </Link>
  );
}
