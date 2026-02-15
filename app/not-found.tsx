import Link from "next/link";

export default function NotFound() {
  return (
    <section className="card">
      <p className="eyebrow">404</p>
      <h1>Page not found</h1>
      <p className="section-copy">
        The page you requested does not exist in this workspace.
      </p>
      <Link className="action-button" href="/">
        Return to workbench
      </Link>
    </section>
  );
}
