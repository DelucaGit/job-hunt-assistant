import type { ReactNode } from "react";
import { RunNowButton } from "./run-now-button";
import { SidebarLink } from "./sidebar-link";
import type { ThemeChoice } from "./theme";
import { ThemeControl } from "./theme-control";

type SidebarDestination = { href: string; label: string };

const workTabs: SidebarDestination[] = [
  { href: "/follow-up", label: "Follow Up" },
  { href: "/ad-contacts", label: "Ad Contacts" },
  { href: "/cold-contacts", label: "Cold Contacts" },
  { href: "/orphan-ads", label: "Orphan Ads" },
];

const archiveTabs: SidebarDestination[] = [{ href: "/history", label: "History" }];

const settingsLinks: SidebarDestination[] = [
  { href: "/target-companies", label: "Target Companies" },
  { href: "/settings/target-profile", label: "Target Profile" },
  { href: "/settings/about-me", label: "About Me" },
];

function SidebarGroup({
  heading,
  headingId,
  children,
}: {
  heading: string;
  headingId: string;
  children: ReactNode;
}) {
  return (
    <section className="sidebar-group" aria-labelledby={headingId}>
      <h2 id={headingId} className="sidebar-group-heading">
        {heading}
      </h2>
      {children}
    </section>
  );
}

function DestinationList({ destinations }: { destinations: SidebarDestination[] }) {
  return (
    <ul className="sidebar-list">
      {destinations.map((destination) => (
        <li key={destination.href}>
          <SidebarLink href={destination.href} label={destination.label} />
        </li>
      ))}
    </ul>
  );
}

export function Sidebar({ themeChoice }: { themeChoice: ThemeChoice }) {
  return (
    <aside className="sidebar">
      <p className="sidebar-brand">Job Hunt Assistant</p>
      <nav className="sidebar-nav" aria-label="Main">
        <SidebarGroup heading="Work" headingId="sidebar-work">
          <DestinationList destinations={workTabs} />
          <hr className="sidebar-divider" />
          <DestinationList destinations={archiveTabs} />
        </SidebarGroup>
        <SidebarGroup heading="Settings" headingId="sidebar-settings">
          <DestinationList destinations={settingsLinks} />
          <ThemeControl initialChoice={themeChoice} />
        </SidebarGroup>
      </nav>
      <div className="sidebar-footer">
        <RunNowButton />
      </div>
    </aside>
  );
}
