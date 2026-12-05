import type { Metadata } from "next";
import { cookies } from "next/headers";
import type { ReactNode } from "react";
import { Sidebar } from "./sidebar/sidebar";
import { parseThemeChoice, themeAttributeFor, themeCookieName } from "./sidebar/theme";
import "./globals.css";

export const metadata: Metadata = {
  title: "Job Hunt Assistant",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const cookieStore = await cookies();
  const themeChoice = parseThemeChoice(cookieStore.get(themeCookieName)?.value);

  return (
    <html lang="en" data-theme={themeAttributeFor(themeChoice)}>
      <body>
        <div className="app-shell">
          <Sidebar themeChoice={themeChoice} />
          <main className="app-content">{children}</main>
        </div>
      </body>
    </html>
  );
}
