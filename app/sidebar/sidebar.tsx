import { connection } from "next/server";
import type { ReactNode } from "react";
import { Building2, type LucideIcon, SquarePlus, Target, UserRound } from "lucide-react";
import { sharedAppCore } from "@/composition/shared-app-core";
import type { CountedTabName, TabCount, TabCounts, TabName } from "@/core";
import { currentDailyRunState } from "../actions";
import { contactWorkInProgress } from "../add-job-ad/contact-work";
import { ContactWorkWatcher } from "./contact-work-watcher";
import { DailyRunCard } from "./daily-run-card";
import { type MenuDestination, MobileMenu } from "./mobile-menu";
import { SidebarLink } from "./sidebar-link";
import { tabNames, tabPath, tabs } from "../tabs";
import type { ThemeChoice } from "./theme";
import { ThemeControl } from "./theme-control";

type SidebarDestination = { href: string; label: string; icon: LucideIcon; count?: TabCount };

function isCountedTab(name: TabName, counts: TabCounts): name is CountedTabName {
  return Object.hasOwn(counts, name);
}

function tabDestination(name: TabName, count?: TabCount): SidebarDestination {
  return { href: tabPath(name), label: name, icon: tabs[name].icon, count };
}

function workTabsWith(counts: TabCounts): SidebarDestination[] {
  return tabNames.filter((name) => isCountedTab(name, counts)).map((name) => tabDestination(name, counts[name]));
}

function archiveTabsWith(counts: TabCounts): SidebarDestination[] {
  return tabNames.filter((name) => !isCountedTab(name, counts)).map((name) => tabDestination(name));
}

const settingsLinks: SidebarDestination[] = [
  { href: "/target-companies", label: "Target Companies", icon: Building2 },
  { href: "/settings/target-profile", label: "Target Profile", icon: Target },
  { href: "/settings/about-me", label: "About Me", icon: UserRound },
];

const addJobAdLink: SidebarDestination = { href: "/add-job-ad", label: "Add Job Ad", icon: SquarePlus };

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

function TabCountLabel({ count }: { count: TabCount }) {
  return (
    <span className="sidebar-count">
      {count.total}
      {count.unseen > 0 && <span className="sidebar-unseen-count"> · {count.unseen} new</span>}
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
                <TabCountLabel count={destination.count} />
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
  const counts = core.tabCounts();
  const dailyRunState = await currentDailyRunState();
  const workTabs = workTabsWith(counts);
  const archiveTabs = archiveTabsWith(counts);

  return (
    <MobileMenu destinations={menuDestinationsOf([...workTabs, ...archiveTabs, ...settingsLinks, addJobAdLink])}>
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
        <DailyRunCard stateAtRender={dailyRunState} />
        <DestinationList destinations={[addJobAdLink]} />
        <ContactWorkWatcher runningAtRender={contactWorkInProgress()} />
      </div>
    </MobileMenu>
  );
}
