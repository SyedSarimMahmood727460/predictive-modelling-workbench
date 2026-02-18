import Link from "next/link";

import { HeroNav } from "@/components/hero-nav";

export default function HomePage() {
  return (
    <div className="landing-stack">
      <section className="hero landing-hero">
        <HeroNav active="home" />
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
          <div className="button-row">
            <Link className="action-button" href="/workbench">
              Go to Workbench
            </Link>
          </div>
        </article>

        <article className="card landing-info-card">
          <h2>Database</h2>
          <p>
            Explore available datasets, inspect files, preview records, and access
            downloadable dataset archives.
          </p>
          <div className="button-row">
            <Link className="action-button" href="/database">
              Go to Database
            </Link>
          </div>
        </article>
      </section>
    </div>
  );
}
