"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import type { ReactNode } from "react";

const rowLinkSelector = "a.contact-list-link";
const openContactSelector = ".contact-detail-pane .contact-detail";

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
  return rows.findIndex((row) => row.getAttribute("href") === pathname);
}

function nextRowIndex(current: number, step: number, count: number): number {
  if (current === -1) return step > 0 ? 0 : count - 1;
  return Math.min(Math.max(current + step, 0), count - 1);
}

function focusOpenContact() {
  document.querySelector<HTMLElement>(openContactSelector)?.focus({ preventScroll: true });
}

export function KeyboardNavigableContactList({ tabPath, children }: { tabPath: string; children: ReactNode }) {
  const listRef = useRef<HTMLUListElement>(null);
  const pathname = usePathname();
  const router = useRouter();
  const previousPathname = useRef(pathname);
  const rowToFocusOnClose = useRef<string | null>(null);

  useEffect(() => {
    if (previousPathname.current === pathname) return;
    previousPathname.current = pathname;
    if (pathname === tabPath) {
      const returningRow = rowToFocusOnClose.current;
      rowToFocusOnClose.current = null;
      rowLinksIn(listRef.current)
        .find((row) => row.getAttribute("href") === returningRow)
        ?.focus();
      return;
    }
    focusOpenContact();
  }, [pathname, tabPath]);

  useEffect(() => {
    function moveHighlight(event: KeyboardEvent, step: number) {
      const rows = rowLinksIn(listRef.current);
      if (rows.length === 0) return;
      event.preventDefault();
      const next = nextRowIndex(startingRowIndex(rows, pathname), step, rows.length);
      rows[next]?.focus();
    }

    function closeOpenContact(event: KeyboardEvent) {
      if (pathname === tabPath) return;
      event.preventDefault();
      rowToFocusOnClose.current = pathname;
      router.push(tabPath);
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || hasModifier(event) || isTypingIn(event.target)) return;
      const step = stepFor(event.key);
      if (step !== null) {
        moveHighlight(event, step);
        return;
      }
      if (event.key === "Escape") closeOpenContact(event);
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [pathname, router, tabPath]);

  return (
    <ul ref={listRef} className="contact-list">
      {children}
    </ul>
  );
}
