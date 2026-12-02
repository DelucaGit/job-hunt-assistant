"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

function isCurrentSection(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SidebarLink({
  href,
  label,
  trailing,
}: {
  href: string;
  label: string;
  trailing?: ReactNode;
}) {
  const pathname = usePathname();

  return (
    <Link
      href={href}
      className="sidebar-link"
      aria-current={isCurrentSection(pathname, href) ? "page" : undefined}
    >
      <span className="sidebar-link-label">{label}</span>
      {trailing}
    </Link>
  );
}
