import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { RunNowButton } from "./run-now-button";
import { TabNav } from "./tab-nav";
import "./globals.css";

export const metadata: Metadata = {
  title: "Job Hunt Assistant",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="header">
          <h1>Job Hunt Assistant</h1>
          <nav className="settings-links" aria-label="Settings">
            <Link href="/target-companies">Target Companies</Link>
            <Link href="/settings/target-profile">Target Profile</Link>
            <Link href="/settings/about-me">About Me</Link>
          </nav>
          <RunNowButton />
        </header>
        <TabNav />
        <main>{children}</main>
      </body>
    </html>
  );
}
