import Link from "next/link";
import { notFound } from "next/navigation";

import { DatasetFileBrowser } from "@/components/dataset-file-browser";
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
      <p className="eyebrow">Dataset explorer</p>
      <h1>{dataset.name}</h1>
      <p className="section-copy">{dataset.description}</p>
      <p className="meta">Files available: {files.length}</p>
      <p>
        <a
          className="inline-button dataset-download-button"
          href={dataset.downloadUrl}
          target="_blank"
          rel="noreferrer"
        >
          Download dataset zip
        </a>
      </p>
      <p>
        <Link className="text-link" href="/datasets">
          Back to all datasets
        </Link>
      </p>

      <DatasetFileBrowser datasetId={dataset.id} files={files} />
    </section>
  );
}
