import { connection } from "next/server";
import type { ReactNode } from "react";
import {
  BriefcaseBusiness,
  Building2,
  FileQuestionMark,
  History,
  type LucideIcon,
  MessageSquareReply,
  Snowflake,
  Target,
  UserRound,
} from "lucide-react";
import { sharedAppCore } from "@/composition/shared-app-core";
import type { UnseenCounts, TabCounts } from "@/core";
import { DailyRunCard } from "./daily-run-card";
import { type MenuDestination, MobileMenu } from "./mobile-menu";
import { SidebarLink } from "./sidebar-link";
import type { ThemeChoice } from "./theme";
import { ThemeControl } from "./theme-control";

type SidebarDestination = { href: string; label: string; icon: LucideIcon; count?: number; unseenCount?: number };

function workTabsWith(counts: TabCounts, unseenCounts: UnseenCounts): SidebarDestination[] {
  return [
    {
      href: "/follow-up",
      label: "Follow Up",
      icon: MessageSquareReply,
      count: counts.followUp,
      unseenCount: unseenCounts.followUp,
    },
    {
      href: "/ad-contacts",
      label: "Ad Contacts",
      icon: BriefcaseBusiness,
      count: counts.adContacts,
      unseenCount: unseenCounts.adContacts,
    },
    {
      href: "/cold-contacts",
      label: "Cold Contacts",
      icon: Snowflake,
      count: counts.coldContacts,
      unseenCount: unseenCounts.coldContacts,
    },
    { href: "/orphan-ads", label: "Orphan Ads", icon: FileQuestionMark, count: counts.orphanAds, unseenCount: unseenCounts.orphanAds },
  ];
}

const archiveTabs: SidebarDestination[] = [{ href: "/history", label: "History", icon: History }];

const settingsLinks: SidebarDestination[] = [
  { href: "/target-companies", label: "Target Companies", icon: Building2 },
  { href: "/settings/target-profile", label: "Target Profile", icon: Target },
  { href: "/settings/about-me", label: "About Me", icon: UserRound },
];

function menuDestinationsOf(destinations: SidebarDestination[]): MenuDestination[] {
  return destinations.map(({ href, label }) => ({ href, label }));
}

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

function TabCount({ count, unseenCount = 0 }: { count: number; unseenCount?: number }) {
  return (
    <span className="sidebar-count">
      {count}
      {unseenCount > 0 && <span className="sidebar-unseen-count"> · {unseenCount} new</span>}
    </span>
  );
}

function DestinationList({ destinations }: { destinations: SidebarDestination[] }) {
  return (
    <ul className="sidebar-list">
      {destinations.map((destination) => (
        <li key={destination.href}>
          <SidebarLink
            href={destination.href}
            label={destination.label}
            icon={<destination.icon className="sidebar-link-icon" size={16} aria-hidden="true" />}
            trailing={
              destination.count === undefined ? undefined : (
                <TabCount count={destination.count} unseenCount={destination.unseenCount} />
              )
            }
          />
        </li>
      ))}
    </ul>
  );
}

export async function Sidebar({ themeChoice }: { themeChoice: ThemeChoice }) {
  await connection();
  const core = sharedAppCore();
  const workTabs = workTabsWith(core.tabCounts(), core.unseenCounts());

  return (
    <MobileMenu destinations={menuDestinationsOf([...workTabs, ...archiveTabs, ...settingsLinks])}>
      <p className="sidebar-brand">
        <span className="sidebar-brand-mark" aria-hidden="true">
          JH
        </span>
        <span className="sidebar-brand-name">Job Hunt Assistant</span>
      </p>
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
        <DailyRunCard />
      </div>
    </MobileMenu>
  );
}
