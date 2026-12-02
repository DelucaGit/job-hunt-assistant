import type { ReactNode } from "react";
import { ContactTabLayout } from "../contact-tab/contact-tab-layout";

export const dynamic = "force-dynamic";

export default function ColdContactsLayout({ children }: { children: ReactNode }) {
  return <ContactTabLayout slug="cold-contacts">{children}</ContactTabLayout>;
}
