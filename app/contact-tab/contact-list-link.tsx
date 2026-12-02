"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useCurrentQuery } from "./use-current-query";

export function ContactListLink({ href, children }: { href: string; children: ReactNode }) {
  const isSelected = usePathname() === href;
  const query = useCurrentQuery();

  return (
    <Link href={`${href}${query}`} className="contact-list-link" aria-current={isSelected ? "page" : undefined}>
      {children}
    </Link>
  );
}
