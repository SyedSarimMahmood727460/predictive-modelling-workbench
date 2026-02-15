import Link from "next/link";

import { ModelWorkbench } from "@/components/model-workbench";

export default function HomePage() {
  return (
    <div className="page-grid">
      <section className="hero">
        <p className="eyebrow">Model workbench</p>
        <h1>Build, compare, and run predictive models across datasets.</h1>
        <p className="hero-copy">
          Browse available models, configure run settings, evaluate performance, and
          switch datasets as your project grows.
        </p>
        <div className="hero-actions">
          <Link className="action-button" href="/datasets">
            Browse Datasets
          </Link>
        </div>
      </section>
      <ModelWorkbench />
    </div>
  );
}
