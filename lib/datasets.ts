import { promises as fs } from "fs";
import path from "path";

import { DatasetFile, DatasetSummary, FilePreviewResponse, PreviewRow } from "@/lib/types";

export const DATASET_ID = "ms-smyril-2010";
const DATASET_ROOT = path.join(process.cwd(), "rawdata");
const DATASET_DOWNLOAD_URL =
  "https://github.com/AllDataSets/MS-Smyril-Sensor-Dataset-2010-/releases/tag/data-ms-smyril-2010-v1.0.0";

export function getDatasetSummaries(): DatasetSummary[] {
  return [
    {
      id: DATASET_ID,
      name: "MS Smyril Sensor Dataset (2010)",
      description:
        "Raw multi-sensor CSV files used for ship energy consumption prediction.",
      fileCount: 20,
      downloadUrl: DATASET_DOWNLOAD_URL
    }
  ];
}

function assertDataset(datasetId: string): void {
  if (datasetId !== DATASET_ID) {
    throw new Error(`Unknown dataset id: ${datasetId}`);
  }
}

export async function listDatasetFiles(datasetId: string): Promise<DatasetFile[]> {
  assertDataset(datasetId);
  const entries = await fs.readdir(DATASET_ROOT, { withFileTypes: true });
  const files = await Promise.all(
    entries
      .filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith(".csv"))
      .map(async (entry) => {
        const filePath = path.join(DATASET_ROOT, entry.name);
        const stat = await fs.stat(filePath);
        return {
          name: entry.name,
          sizeBytes: stat.size
        };
      })
  );

  return files.sort((a, b) => a.name.localeCompare(b.name));
}

function resolveSafeDatasetFile(datasetId: string, fileName: string): string {
  assertDataset(datasetId);

  if (!fileName.toLowerCase().endsWith(".csv")) {
    throw new Error("Only CSV files are supported.");
  }
  if (fileName.includes("/") || fileName.includes("\\") || fileName.includes("..")) {
    throw new Error("Invalid file path.");
  }

  const resolved = path.join(DATASET_ROOT, fileName);
  if (!resolved.startsWith(DATASET_ROOT)) {
    throw new Error("Invalid resolved path.");
  }

  return resolved;
}

export async function previewDatasetFile(
  datasetId: string,
  fileName: string,
  rowLimit = 12
): Promise<FilePreviewResponse> {
  const filePath = resolveSafeDatasetFile(datasetId, fileName);
  const content = await fs.readFile(filePath, "utf8");
  const rows = content
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  let minValue: number | null = null;
  let maxValue: number | null = null;

  const preview: PreviewRow[] = [];

  for (let index = 0; index < rows.length; index += 1) {
    const row = rows[index];
    const [ticks = "", value = ""] = row.split(",", 2);
    if (index < rowLimit) {
      preview.push({ ticks, value });
    }

    const numeric = Number(value);
    if (Number.isFinite(numeric)) {
      minValue = minValue === null ? numeric : Math.min(minValue, numeric);
      maxValue = maxValue === null ? numeric : Math.max(maxValue, numeric);
    }
  }

  return {
    datasetId,
    fileName,
    rowCountApprox: rows.length,
    preview,
    minValue,
    maxValue
  };
}
