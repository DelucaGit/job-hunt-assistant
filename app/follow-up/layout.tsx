import type { ReactNode } from "react";
import { ContactTabLayout } from "../contact-tab/contact-tab-layout";

export const dynamic = "force-dynamic";

export default function FollowUpLayout({ children }: { children: ReactNode }) {
  return <ContactTabLayout slug="follow-up">{children}</ContactTabLayout>;
}
