import Link from "next/link";

import { HeroNav } from "@/components/hero-nav";

export default function NotFound() {
  return (
    <section className="hero">
      <HeroNav active="home" />
      <p className="eyebrow">404</p>
      <h1>Page not found</h1>
      <p className="hero-copy">
        The page you requested does not exist in this workspace.
      </p>
      <Link className="action-button" href="/">
        Return to workbench
      </Link>
    </section>
  );
}
