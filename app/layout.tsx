import type { Metadata } from "next";
import Link from "next/link";

import "./globals.css";

export const metadata: Metadata = {
  title: "Predictive Modeling Workbench",
  description:
    "Landing, database explorer, and workbench for multi-dataset predictive modeling.",
  icons: {
    icon: "/icon.svg"
  }
};

export default function RootLayout({
  children
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <div className="app-shell">
          <div className="promo-strip" role="status" aria-live="polite">
            Explore datasets, run models, and review production-ready prediction metrics.
          </div>
          <header className="topbar">
            <div className="topbar-inner">
              <Link className="brand" href="/">
                <span className="brand-mark" aria-hidden="true">
                  PM
                </span>
                <span className="brand-name">Predictive Modeling Workbench</span>
              </Link>
              <nav className="topnav" aria-label="Primary navigation">
                <Link href="/">Home</Link>
                <Link href="/workbench">Workbench</Link>
                <Link href="/database">Database</Link>
              </nav>
            </div>
          </header>
          <main className="content">{children}</main>
        </div>
      </body>
    </html>
  );
}
