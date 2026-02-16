import Link from "next/link";

import { getDatasetSummaries } from "@/lib/datasets";

export default function DatasetsPage() {
  const datasets = getDatasetSummaries();

  return (
    <section className="dataset-page">
      <p className="eyebrow">Dataset catalog</p>
      <h1>Available datasets</h1>
      <p className="section-copy">
        Click a dataset to inspect all available CSV files and preview individual
        records before running predictions.
      </p>

      <div className="dataset-cards">
        {datasets.map((dataset) => (
          <article className="card dataset-card" key={dataset.id}>
            <h2>{dataset.name}</h2>
            <p>{dataset.description}</p>
            <p className="meta">
              <strong>{dataset.fileCount}</strong> files
            </p>
            <div className="button-row">
              <Link className="action-button" href={`/datasets/${dataset.id}`}>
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
