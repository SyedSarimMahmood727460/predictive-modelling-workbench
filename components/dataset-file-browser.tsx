"use client";

import { useMemo, useState } from "react";

import { DatasetFile, FilePreviewResponse } from "@/lib/types";

interface DatasetFileBrowserProps {
  datasetId: string;
  files: DatasetFile[];
}

function toHumanSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function DatasetFileBrowser({ datasetId, files }: DatasetFileBrowserProps) {
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [preview, setPreview] = useState<FilePreviewResponse | null>(null);
  const [loadingFile, setLoadingFile] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const sortedFiles = useMemo(
    () => [...files].sort((a, b) => a.name.localeCompare(b.name)),
    [files]
  );

  const loadPreview = async (fileName: string) => {
    setSelectedFile(fileName);
    setLoadingFile(true);
    setErrorMessage(null);

    try {
      const response = await fetch(
        `/api/datasets/${datasetId}/files/${encodeURIComponent(fileName)}?rows=12`
      );
      const payload = (await response.json()) as FilePreviewResponse | { error: string };
      if (!response.ok || !("preview" in payload)) {
        const message = "error" in payload ? payload.error : "Unable to load preview.";
        throw new Error(message);
      }
      setPreview(payload);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Unknown error.");
      setPreview(null);
    } finally {
      setLoadingFile(false);
    }
  };

  return (
    <div className="dataset-browser">
      <section className="card">
        <h2>Dataset files</h2>
        <p className="section-copy">
          Click any file to inspect sample rows and quick value stats.
        </p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>File name</th>
                <th>Size</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {sortedFiles.map((file) => (
                <tr key={file.name}>
                  <td>{file.name}</td>
                  <td>{toHumanSize(file.sizeBytes)}</td>
                  <td>
                    <button
                      type="button"
                      className="inline-button"
                      onClick={() => void loadPreview(file.name)}
                      disabled={loadingFile && selectedFile === file.name}
                    >
                      {loadingFile && selectedFile === file.name ? "Loading..." : "Preview"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card">
        <h2>File preview</h2>
        {errorMessage ? <p className="error-banner">{errorMessage}</p> : null}
        {!preview ? (
          <p className="section-copy">Select a file to load preview rows.</p>
        ) : (
          <>
            <ul className="details-list">
              <li>File: {preview.fileName}</li>
              <li>Approx rows: {preview.rowCountApprox}</li>
              <li>
                Numeric range:{" "}
                {preview.minValue !== null ? preview.minValue.toFixed(4) : "-"} to{" "}
                {preview.maxValue !== null ? preview.maxValue.toFixed(4) : "-"}
              </li>
            </ul>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>ticks</th>
                    <th>value</th>
                  </tr>
                </thead>
                <tbody>
                  {preview.preview.map((row, idx) => (
                    <tr key={`${row.ticks}-${idx}`}>
                      <td>{row.ticks}</td>
                      <td>{row.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
