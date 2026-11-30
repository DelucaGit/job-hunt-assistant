import type { Metadata } from "next";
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
          <RunNowButton />
        </header>
        <TabNav />
        <main>{children}</main>
      </body>
    </html>
  );
}
