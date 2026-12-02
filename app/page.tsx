import { redirect } from "next/navigation";
import { sharedAppCore } from "@/composition/shared-app-core";
import type { StartTab } from "@/core";

export const dynamic = "force-dynamic";

const startTabPaths: Record<StartTab, string> = {
  "Follow Up": "/follow-up",
  "Ad Contacts": "/ad-contacts",
};

export default function HomePage() {
  redirect(startTabPaths[sharedAppCore().startTab()]);
}
