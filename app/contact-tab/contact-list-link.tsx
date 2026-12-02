"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

export function ContactListLink({ href, children }: { href: string; children: ReactNode }) {
  const isSelected = usePathname() === href;

  return (
    <Link href={href} className="contact-list-link" aria-current={isSelected ? "page" : undefined}>
      {children}
    </Link>
  );
}
