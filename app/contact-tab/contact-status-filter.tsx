"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import type { ContactStatus } from "@/core";
import { chosenStatusFilter, statusFilterParam } from "./contact-tabs";

function FilterLink({ href, isActive, label }: { href: string; isActive: boolean; label: string }) {
  return (
    <Link href={href} className="contact-status-filter-link" aria-current={isActive ? "true" : undefined}>
      {label}
    </Link>
  );
}

export function ContactStatusFilter({ statusFilters }: { statusFilters: ContactStatus[] }) {
  const pathname = usePathname();
  const chosenStatus = chosenStatusFilter(statusFilters, useSearchParams().get(statusFilterParam));
  const hrefFor = (status: ContactStatus) => `${pathname}?${new URLSearchParams({ [statusFilterParam]: status })}`;

  return (
    <div className="contact-status-filter" role="group" aria-label="Filter by status">
      <FilterLink href={pathname} isActive={chosenStatus === null} label="All" />
      {statusFilters.map((status) => (
        <FilterLink key={status} href={hrefFor(status)} isActive={chosenStatus === status} label={status} />
      ))}
    </div>
  );
}
