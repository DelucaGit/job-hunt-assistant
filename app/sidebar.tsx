import { connection } from "next/server";
import type { ReactNode } from "react";
import { sharedAppCore } from "@/composition/shared-app-core";
import type { TabCounts } from "@/core";
import { RunNowButton } from "./run-now-button";
import { SidebarLink } from "./sidebar-link";
import type { ThemeChoice } from "./theme";
import { ThemeControl } from "./theme-control";

type SidebarDestination = { href: string; label: string; count?: number };

function workTabsWith(counts: TabCounts): SidebarDestination[] {
  return [
    { href: "/follow-up", label: "Follow Up", count: counts.followUp },
    { href: "/ad-contacts", label: "Ad Contacts", count: counts.adContacts },
    { href: "/cold-contacts", label: "Cold Contacts", count: counts.coldContacts },
    { href: "/orphan-ads", label: "Orphan Ads", count: counts.orphanAds },
  ];
}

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

function TabCount({ count }: { count: number }) {
  return <span className="sidebar-count">{count}</span>;
}

function DestinationList({ destinations }: { destinations: SidebarDestination[] }) {
  return (
    <ul className="sidebar-list">
      {destinations.map((destination) => (
        <li key={destination.href}>
          <SidebarLink
            href={destination.href}
            label={destination.label}
            trailing={destination.count === undefined ? undefined : <TabCount count={destination.count} />}
          />
        </li>
      ))}
    </ul>
  );
}

export async function Sidebar({ themeChoice }: { themeChoice: ThemeChoice }) {
  await connection();
  const workTabs = workTabsWith(sharedAppCore().tabCounts());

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
