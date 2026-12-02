import {
  BriefcaseBusiness,
  FileQuestionMark,
  History,
  type LucideIcon,
  MessageSquareReply,
  Snowflake,
} from "lucide-react";
import type { TabName } from "@/core";

export const tabs = {
  "Follow Up": { slug: "follow-up", icon: MessageSquareReply },
  "Ad Contacts": { slug: "ad-contacts", icon: BriefcaseBusiness },
  "Cold Contacts": { slug: "cold-contacts", icon: Snowflake },
  "Orphan Ads": { slug: "orphan-ads", icon: FileQuestionMark },
  History: { slug: "history", icon: History },
} as const satisfies Record<TabName, { slug: string; icon: LucideIcon }>;

export const tabNames = Object.keys(tabs) as TabName[];

export type TabSlug<Name extends TabName = TabName> = (typeof tabs)[Name]["slug"];

export function tabPath(name: TabName): string {
  return `/${tabs[name].slug}`;
}
