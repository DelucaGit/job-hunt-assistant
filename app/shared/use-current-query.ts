"use client";

import { useSearchParams } from "next/navigation";

export function useCurrentQuery(): string {
  const query = useSearchParams().toString();
  return query === "" ? "" : `?${query}`;
}
