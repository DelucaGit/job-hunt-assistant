"use client";

import { Menu, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { type ReactNode, useState } from "react";

export type MenuDestination = { href: string; label: string };

const appName = "Job Hunt Assistant";
const sidebarId = "sidebar";

function currentLabelAt(pathname: string, destinations: MenuDestination[]): string {
  const matches = destinations.filter(
    (destination) => pathname === destination.href || pathname.startsWith(`${destination.href}/`),
  );
  const closest = matches.sort((a, b) => b.href.length - a.href.length)[0];
  return closest?.label ?? appName;
}

export function MobileMenu({ destinations, children }: { destinations: MenuDestination[]; children: ReactNode }) {
  const pathname = usePathname();
  const [openAtPath, setOpenAtPath] = useState<string | null>(null);
  const isOpen = openAtPath === pathname;
  const ToggleIcon = isOpen ? X : Menu;

  return (
    <>
      <header className="mobile-top-bar">
        <button
          type="button"
          className="mobile-menu-button"
          aria-label="Menu"
          aria-expanded={isOpen}
          aria-controls={sidebarId}
          onClick={() => setOpenAtPath(isOpen ? null : pathname)}
        >
          <ToggleIcon size={20} aria-hidden="true" />
        </button>
        <p className="mobile-top-bar-title">{currentLabelAt(pathname, destinations)}</p>
      </header>
      <aside id={sidebarId} className="sidebar" data-menu-open={isOpen}>
        {children}
      </aside>
    </>
  );
}
