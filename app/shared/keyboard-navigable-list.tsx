"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { useCurrentQuery } from "./use-current-query";

const rowLinkSelector = "a.list-row-link";
const openItemSelector = ".detail-pane .opened-item";

function isTypingIn(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  return target.closest("input, textarea, select") !== null;
}

function hasModifier(event: KeyboardEvent): boolean {
  return event.altKey || event.ctrlKey || event.metaKey;
}

function stepFor(key: string): number | null {
  if (key === "ArrowDown" || key === "j") return 1;
  if (key === "ArrowUp" || key === "k") return -1;
  return null;
}

function rowLinksIn(list: HTMLElement | null): HTMLAnchorElement[] {
  return list ? Array.from(list.querySelectorAll<HTMLAnchorElement>(rowLinkSelector)) : [];
}

function startingRowIndex(rows: HTMLAnchorElement[], pathname: string): number {
  const focused = rows.indexOf(document.activeElement as HTMLAnchorElement);
  if (focused !== -1) return focused;
  return rows.findIndex((row) => row.pathname === pathname);
}

function nextRowIndex(current: number, step: number, count: number): number {
  if (current === -1) return step > 0 ? 0 : count - 1;
  return Math.min(Math.max(current + step, 0), count - 1);
}

function focusOpenItem() {
  document.querySelector<HTMLElement>(openItemSelector)?.focus({ preventScroll: true });
}

// The list in a ListDetailPanes list pane. Its rows are ListRowLinks inside <li>s. Arrow keys or j/k move
// between rows, Escape closes the open item and returns focus to its row, and opening an item focuses the
// element with the "opened-item" class (and tabIndex -1) in the detail pane.
export function KeyboardNavigableList({ tabPath, children }: { tabPath: string; children: ReactNode }) {
  const listRef = useRef<HTMLUListElement>(null);
  const pathname = usePathname();
  const router = useRouter();
  const query = useCurrentQuery();
  const previousPathname = useRef(pathname);
  const rowToFocusOnClose = useRef<string | null>(null);

  useEffect(() => {
    if (previousPathname.current === pathname) return;
    previousPathname.current = pathname;
    if (pathname === tabPath) {
      const returningRow = rowToFocusOnClose.current;
      rowToFocusOnClose.current = null;
      rowLinksIn(listRef.current)
        .find((row) => row.pathname === returningRow)
        ?.focus();
      return;
    }
    focusOpenItem();
  }, [pathname, tabPath]);

  useEffect(() => {
    rowLinksIn(listRef.current)
      .find((row) => row.pathname === pathname)
      ?.scrollIntoView({ block: "nearest" });
  }, [pathname]);

  useEffect(() => {
    function moveHighlight(event: KeyboardEvent, step: number) {
      const rows = rowLinksIn(listRef.current);
      if (rows.length === 0) return;
      event.preventDefault();
      const next = nextRowIndex(startingRowIndex(rows, pathname), step, rows.length);
      rows[next]?.focus();
    }

    function closeOpenItem(event: KeyboardEvent) {
      if (pathname === tabPath) return;
      event.preventDefault();
      rowToFocusOnClose.current = pathname;
      router.push(`${tabPath}${query}`);
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || hasModifier(event) || isTypingIn(event.target)) return;
      const step = stepFor(event.key);
      if (step !== null) {
        moveHighlight(event, step);
        return;
      }
      if (event.key === "Escape") closeOpenItem(event);
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [pathname, query, router, tabPath]);

  return (
    <ul ref={listRef} className="navigable-list">
      {children}
    </ul>
  );
}
