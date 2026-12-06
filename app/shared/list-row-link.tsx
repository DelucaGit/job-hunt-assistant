"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useCurrentQuery } from "./use-current-query";

// A row of a KeyboardNavigableList that opens its item in the detail pane, highlighted while that item is open.
export function ListRowLink({ href, children }: { href: string; children: ReactNode }) {
  const isSelected = usePathname() === href;
  const query = useCurrentQuery();

  return (
    <Link href={`${href}${query}`} className="list-row-link" aria-current={isSelected ? "page" : undefined}>
      {children}
    </Link>
  );
}
