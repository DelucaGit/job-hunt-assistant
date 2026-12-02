import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Sidebar } from "./sidebar";
import "./globals.css";

export const metadata: Metadata = {
  title: "Job Hunt Assistant",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="app-shell">
          <Sidebar />
          <main className="app-content">{children}</main>
        </div>
      </body>
    </html>
  );
}
