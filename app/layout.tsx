import type { Metadata } from "next";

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
          <main className="content">{children}</main>
        </div>
      </body>
    </html>
  );
}
