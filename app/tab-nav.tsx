"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const tabs = [
  { href: "/ad-contacts", label: "Ad Contacts" },
  { href: "/orphan-ads", label: "Orphan Ads" },
  { href: "/cold-contacts", label: "Cold Contacts" },
  { href: "/follow-up", label: "Follow Up" },
  { href: "/history", label: "History" },
];

export function TabNav() {
  const pathname = usePathname();

  return (
    <nav className="tabs" aria-label="Tabs">
      {tabs.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          className="tab"
          aria-current={pathname === tab.href ? "page" : undefined}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
