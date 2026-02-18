import Link from "next/link";
import { notFound } from "next/navigation";

import { DatasetFileBrowser } from "@/components/dataset-file-browser";
import { HeroNav } from "@/components/hero-nav";
import { getDatasetSummaries, listDatasetFiles } from "@/lib/datasets";

interface DatasetDetailPageProps {
  params: Promise<{
    datasetId: string;
  }>;
}

export default async function DatasetDetailPage({
  params
}: DatasetDetailPageProps) {
  const { datasetId } = await params;
  const dataset = getDatasetSummaries().find((item) => item.id === datasetId);

  if (!dataset) {
    notFound();
  }

  const files = await listDatasetFiles(dataset.id);

  return (
    <section className="dataset-page">
      <section className="hero">
        <HeroNav active="database" />
        <p className="eyebrow">Dataset explorer</p>
        <h1>{dataset.name}</h1>
        <p className="hero-copy">{dataset.description}</p>
        <p className="meta">Files available: {files.length}</p>
        <div className="button-row">
          <a
            className="inline-button dataset-download-button"
            href={dataset.downloadUrl}
            target="_blank"
            rel="noreferrer"
          >
            Download dataset zip
          </a>
          <Link className="landing-secondary-button" href="/database">
            Back to database
          </Link>
        </div>
      </section>

      <DatasetFileBrowser datasetId={dataset.id} files={files} />
    </section>
  );
}
