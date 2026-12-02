"use client";

import { Ellipsis } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import type { FocusEvent, FormEvent, KeyboardEvent } from "react";
import { eraseContact } from "./actions";
import type { ContactTabSlug } from "./contact-tab/contact-tabs";

function confirmErase(event: FormEvent<HTMLFormElement>, name: string) {
  const confirmed = window.confirm(`Erase everything about ${name}? They will never be suggested again.`);
  if (!confirmed) event.preventDefault();
}

function menuItemsIn(menu: HTMLElement | null): HTMLElement[] {
  return menu ? Array.from(menu.querySelectorAll<HTMLElement>('[role="menuitem"]')) : [];
}

function nextFocusIndex(key: string, current: number, count: number): number | null {
  switch (key) {
    case "ArrowDown":
      return (current + 1) % count;
    case "ArrowUp":
      return (current - 1 + count) % count;
    case "Home":
      return 0;
    case "End":
      return count - 1;
    default:
      return null;
  }
}

export function ContactOverflowMenu({
  tab,
  contactId,
  name,
}: {
  tab: ContactTabSlug;
  contactId: number;
  name: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (isOpen) menuItemsIn(menuRef.current)[0]?.focus();
  }, [isOpen]);

  function closeAndFocusTrigger() {
    setIsOpen(false);
    triggerRef.current?.focus();
  }

  function handleTriggerKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setIsOpen(true);
    }
  }

  function handleMenuKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      closeAndFocusTrigger();
      return;
    }
    if (event.key === "Tab") {
      setIsOpen(false);
      return;
    }
    const items = menuItemsIn(menuRef.current);
    const current = items.indexOf(document.activeElement as HTMLElement);
    const next = nextFocusIndex(event.key, current, items.length);
    if (next === null) return;
    event.preventDefault();
    items[next]?.focus();
  }

  function closeWhenFocusLeaves(event: FocusEvent<HTMLDivElement>) {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setIsOpen(false);
  }

  return (
    <div className="overflow-menu" onBlur={closeWhenFocusLeaves}>
      <button
        ref={triggerRef}
        type="button"
        className="overflow-menu-trigger"
        aria-label="More actions"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={isOpen ? menuId : undefined}
        onClick={() => setIsOpen((open) => !open)}
        onKeyDown={handleTriggerKeyDown}
      >
        <Ellipsis size={18} aria-hidden="true" />
      </button>
      {isOpen && (
        <div
          ref={menuRef}
          id={menuId}
          role="menu"
          aria-label="More actions"
          className="overflow-menu-list"
          onKeyDown={handleMenuKeyDown}
        >
          <form action={eraseContact.bind(null, tab, contactId)} onSubmit={(event) => confirmErase(event, name)}>
            <button type="submit" role="menuitem" className="overflow-menu-item overflow-menu-item-danger">
              Erase everything about this person
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
