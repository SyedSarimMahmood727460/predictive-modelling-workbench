import Link from "next/link";

export default function HomePage() {
  return (
    <div className="landing-stack">
      <section className="landing-hero">
        <p className="eyebrow">Predictive Intelligence</p>
        <h1>Operational forecasting platform for data-driven decision making.</h1>
        <p className="hero-copy">
          A unified environment to inspect datasets, execute configurable machine
          learning models, and evaluate performance with clear diagnostics.
        </p>
        <div className="landing-actions">
          <Link className="action-button" href="/workbench">
            Open Workbench
          </Link>
          <Link className="landing-secondary-button" href="/database">
            Explore Database
          </Link>
        </div>
      </section>

      <section className="landing-cards">
        <article className="card landing-info-card">
          <h2>Workbench</h2>
          <p>
            Configure model parameters, run training jobs, and review key metrics
            including RMSE, MAE, R2, and residual behavior.
          </p>
          <Link className="text-link" href="/workbench">
            Go to Workbench
          </Link>
        </article>

        <article className="card landing-info-card">
          <h2>Database</h2>
          <p>
            Explore available datasets, inspect files, preview records, and access
            downloadable dataset archives.
          </p>
          <Link className="text-link" href="/database">
            Go to Database
          </Link>
        </article>
      </section>
    </div>
  );
}
