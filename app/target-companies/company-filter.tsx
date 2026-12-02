"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { companyFilterParameter } from "./company-name-filter";

function addressWithFilter(pathname: string, filter: string): string {
  const trimmed = filter.trim();
  if (trimmed === "") {
    return pathname;
  }
  return `${pathname}?${new URLSearchParams({ [companyFilterParameter]: trimmed }).toString()}`;
}

export function CompanyFilter({ initialFilter }: { initialFilter: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const [filter, setFilter] = useState(initialFilter);
  const [, startTransition] = useTransition();

  function changeFilter(next: string) {
    setFilter(next);
    startTransition(() => {
      router.replace(addressWithFilter(pathname, next), { scroll: false });
    });
  }

  return (
    <label className="company-filter">
      Filter companies
      <input
        type="search"
        value={filter}
        onChange={(event) => changeFilter(event.target.value)}
        placeholder="Company name"
        autoComplete="off"
      />
    </label>
  );
}
