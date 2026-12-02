import type { ReactNode } from "react";
import { ContactTabLayout } from "../contact-tab/contact-tab-layout";

export const dynamic = "force-dynamic";

export default function HistoryLayout({ children }: { children: ReactNode }) {
  return <ContactTabLayout slug="history">{children}</ContactTabLayout>;
}
