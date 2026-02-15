import type { Metadata } from "next";
import Link from "next/link";

import "./globals.css";

export const metadata: Metadata = {
  title: "Ship Energy Studio",
  description:
    "Professional model workbench for ship energy forecasting with configurable ML models."
};

export default function RootLayout({
  children
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <div className="app-shell">
          <div className="promo-strip" role="status" aria-live="polite">
            Storefront visual mode with single-model execution.
          </div>
          <header className="topbar">
            <div className="topbar-inner">
              <Link className="brand" href="/">
                <span className="brand-mark" aria-hidden="true">
                  SE
                </span>
                <span>Ship Energy Studio</span>
              </Link>
              <nav className="topnav" aria-label="Primary navigation">
                <Link href="/">Model Showcase</Link>
                <Link href="/datasets">Datasets</Link>
                <span className="status-pill" aria-label="Execution mode">
                  Single Run Mode
                </span>
              </nav>
            </div>
          </header>
          <main className="content">{children}</main>
        </div>
      </body>
    </html>
  );
}
