import Link from "next/link";

import { HeroNav } from "@/components/hero-nav";
import { getDatasetSummaries } from "@/lib/datasets";

export default function DatabasePage() {
  const datasets = getDatasetSummaries();

  return (
    <section className="dataset-page">
      <section className="hero">
        <HeroNav active="database" />
        <p className="eyebrow">Dataset catalog</p>
        <h1>Available datasets</h1>
        <p className="hero-copy">
          Click a dataset to inspect all available CSV files and preview individual
          records before running predictions.
        </p>
      </section>
      <div className="dataset-cards">
        {datasets.map((dataset) => (
          <article className="card dataset-card" key={dataset.id}>
            <h2>{dataset.name}</h2>
            <p>{dataset.description}</p>
            <p className="meta">
              <strong>{dataset.fileCount}</strong> files
            </p>
            <div className="button-row">
              <Link className="action-button" href={`/database/${dataset.id}`}>
                Show files
              </Link>
              <a
                className="inline-button dataset-download-button"
                href={dataset.downloadUrl}
                target="_blank"
                rel="noreferrer"
              >
                Download zip
              </a>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
