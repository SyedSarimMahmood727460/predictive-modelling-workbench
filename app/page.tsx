import Link from "next/link";

import { ModelWorkbench } from "@/components/model-workbench";

export default function HomePage() {
  return (
    <div className="page-grid">
      <section className="hero">
        <p className="eyebrow">Model showcase</p>
        <h1>Select a model and run a custom forecast with a premium storefront UI.</h1>
        <p className="hero-copy">
          Browse models in a product-style gallery, compare behavior quickly, choose
          one, and run it with your preferred split ratio, seed, and window settings.
        </p>
        <div className="hero-actions">
          <Link className="action-button" href="/datasets">
            Browse Dataset Inventory
          </Link>
        </div>
      </section>
      <ModelWorkbench />
    </div>
  );
}
