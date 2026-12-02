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
  icon,
  trailing,
}: {
  href: string;
  label: string;
  icon: ReactNode;
  trailing?: ReactNode;
}) {
  const pathname = usePathname();

  return (
    <Link
      href={href}
      className="sidebar-link"
      title={label}
      aria-current={isCurrentSection(pathname, href) ? "page" : undefined}
    >
      {icon}
      <span className="sidebar-link-label">{label}</span>
      {trailing}
    </Link>
  );
}
