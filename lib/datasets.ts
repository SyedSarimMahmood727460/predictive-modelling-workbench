import { promises as fs } from "fs";
import path from "path";

import { DatasetFile, DatasetSummary, FilePreviewResponse, PreviewRow } from "@/lib/types";

export const DATASET_ID = "ms-smyril-2010";
const DATASET_ROOT = path.join(process.cwd(), "rawdata");
const DATASET_DOWNLOAD_URL =
  "https://github.com/AllDataSets/MS-Smyril-Sensor-Dataset-2010-/releases/tag/data-ms-smyril-2010-v1.0.0";
const DATASET_SNAPSHOT_PATH = path.join(
  process.cwd(),
  "dataframes",
  "ms-smyril-2010",
  "dataset-snapshot.json"
);

interface SnapshotFile {
  name: string;
  sizeBytes: number;
  rowCountApprox: number;
  minValue: number | null;
  maxValue: number | null;
  preview: PreviewRow[];
}

interface DatasetSnapshot {
  datasetId: string;
  generatedAt?: string;
  files: SnapshotFile[];
}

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

function isPreviewRow(value: unknown): value is PreviewRow {
  if (!value || typeof value !== "object") {
    return false;
  }
  const row = value as Record<string, unknown>;
  return typeof row.ticks === "string" && typeof row.value === "string";
}

function normalizeSnapshotFile(value: unknown): SnapshotFile | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const item = value as Record<string, unknown>;
  if (typeof item.name !== "string" || typeof item.sizeBytes !== "number") {
    return null;
  }

  const rowCountApprox =
    typeof item.rowCountApprox === "number" && Number.isFinite(item.rowCountApprox)
      ? item.rowCountApprox
      : 0;

  const minValue =
    typeof item.minValue === "number" && Number.isFinite(item.minValue)
      ? item.minValue
      : null;
  const maxValue =
    typeof item.maxValue === "number" && Number.isFinite(item.maxValue)
      ? item.maxValue
      : null;

  const preview = Array.isArray(item.preview)
    ? item.preview.filter(isPreviewRow).map((row) => ({ ticks: row.ticks, value: row.value }))
    : [];

  return {
    name: item.name,
    sizeBytes: item.sizeBytes,
    rowCountApprox,
    minValue,
    maxValue,
    preview
  };
}

async function loadSnapshot(datasetId: string): Promise<DatasetSnapshot | null> {
  assertDataset(datasetId);

  try {
    const raw = await fs.readFile(DATASET_SNAPSHOT_PATH, "utf8");
    const parsed = JSON.parse(raw) as {
      datasetId?: unknown;
      generatedAt?: unknown;
      files?: unknown;
    };

    if (parsed.datasetId !== datasetId || !Array.isArray(parsed.files)) {
      return null;
    }

    const files = parsed.files
      .map(normalizeSnapshotFile)
      .filter((file): file is SnapshotFile => file !== null)
      .sort((a, b) => a.name.localeCompare(b.name));

    return {
      datasetId,
      generatedAt: typeof parsed.generatedAt === "string" ? parsed.generatedAt : undefined,
      files
    };
  } catch {
    return null;
  }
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

export async function listDatasetFiles(datasetId: string): Promise<DatasetFile[]> {
  assertDataset(datasetId);

  const snapshot = await loadSnapshot(datasetId);
  if (snapshot && snapshot.files.length > 0) {
    return snapshot.files.map((file) => ({ name: file.name, sizeBytes: file.sizeBytes }));
  }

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

export async function previewDatasetFile(
  datasetId: string,
  fileName: string,
  rowLimit = 12
): Promise<FilePreviewResponse> {
  assertDataset(datasetId);

  const safeLimit = Math.max(1, Math.min(Math.round(rowLimit), 200));

  const snapshot = await loadSnapshot(datasetId);
  if (snapshot) {
    const snapshotFile = snapshot.files.find((file) => file.name === fileName);
    if (snapshotFile) {
      const preview = snapshotFile.preview.slice(0, safeLimit);
      return {
        datasetId,
        fileName,
        rowCountApprox: snapshotFile.rowCountApprox,
        preview,
        minValue: snapshotFile.minValue,
        maxValue: snapshotFile.maxValue
      };
    }
  }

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
    if (index < safeLimit) {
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
