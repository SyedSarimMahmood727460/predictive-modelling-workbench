import { spawn } from "child_process";
import { existsSync } from "fs";
import path from "path";

import { ModelRunResult, RunConfig } from "@/lib/types";

export async function runSelectedModel(
  modelId: string,
  params: Record<string, number | boolean>,
  runConfig: RunConfig,
  datasetId?: string
): Promise<ModelRunResult> {
  const scriptPath = path.join(process.cwd(), "backend", "model_service.py");
  const configuredDatasetDir = process.env.MODEL_DATASET_DIR?.trim();
  const configuredDatasetId = process.env.MODEL_DATASET_ID?.trim();
  const configuredPython = process.env.PYTHON_BIN?.trim();

  let datasetDir = path.join(process.cwd(), "rawdata");
  if (configuredDatasetDir) {
    datasetDir = path.isAbsolute(configuredDatasetDir)
      ? configuredDatasetDir
      : path.join(process.cwd(), configuredDatasetDir);
  }

  const resolvedDatasetId = (datasetId ?? configuredDatasetId ?? "").trim();

  const interpreterCandidates: Array<{
    command: string;
    prefixArgs: string[];
    source: string;
  }> = [];

  if (configuredPython) {
    const looksLikePlaceholder = configuredPython
      .toLowerCase()
      .includes("\\path\\to\\python.exe");
    const likelyAbsolute =
      configuredPython.includes("\\") || configuredPython.includes("/");
    const absoluteExists = !likelyAbsolute || existsSync(configuredPython);

    if (!looksLikePlaceholder && absoluteExists) {
      interpreterCandidates.push({
        command: configuredPython,
        prefixArgs: [],
        source: "PYTHON_BIN"
      });
    }
  }

  interpreterCandidates.push({
    command: "python",
    prefixArgs: [],
    source: "python"
  });
  interpreterCandidates.push({
    command: "py",
    prefixArgs: ["-3"],
    source: "py -3"
  });
  interpreterCandidates.push({
    command: "py",
    prefixArgs: [],
    source: "py"
  });

  const argsBase = [
    scriptPath,
    "--model",
    modelId,
    "--params",
    JSON.stringify(params),
    "--config",
    JSON.stringify(runConfig),
    "--dataset-dir",
    datasetDir
  ];

  if (resolvedDatasetId) {
    argsBase.push("--dataset-id", resolvedDatasetId);
  }

  const attempts: string[] = [];

  const runWithCandidate = (
    index: number,
    resolve: (result: ModelRunResult) => void,
    reject: (error: Error) => void
  ) => {
    if (index >= interpreterCandidates.length) {
      reject(
        new Error(
          [
            "No usable Python interpreter found for backend model execution.",
            `Attempted: ${attempts.join(", ") || "(none)"}`,
            "Set a valid interpreter path via PYTHON_BIN or ensure `python` is available in PATH."
          ].join("\n")
        )
      );
      return;
    }

    const candidate = interpreterCandidates[index];
    attempts.push(candidate.source);

    const child = spawn(candidate.command, [...candidate.prefixArgs, ...argsBase], {
      cwd: process.cwd(),
      stdio: ["ignore", "pipe", "pipe"]
    });

    let stdout = "";
    let stderr = "";

    child.stdout.on("data", (chunk) => {
      stdout += chunk.toString();
    });

    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });

    child.on("error", (error: NodeJS.ErrnoException) => {
      if (error.code === "ENOENT") {
        runWithCandidate(index + 1, resolve, reject);
        return;
      }
      reject(error);
    });

    child.on("close", (code) => {
      if (code !== 0) {
        const cleanStderr = stderr.trim();
        if (cleanStderr.includes("ModuleNotFoundError")) {
          reject(
            new Error(
              [
                "Python dependencies are missing for the backend model service.",
                "Install requirements and retry:",
                "pip install -r requirements.txt",
                "",
                `Raw error: ${cleanStderr}`
              ].join("\n")
            )
          );
          return;
        }

        reject(
          new Error(
            `Model service failed via ${candidate.source} (exit ${code}). ${
              cleanStderr || "No stderr output."
            }`
          )
        );
        return;
      }

      try {
        const parsed = JSON.parse(stdout) as ModelRunResult;
        resolve(parsed);
      } catch (error) {
        reject(
          new Error(
            `Model service returned invalid JSON. ${String(error)}\nRaw output:\n${stdout}`
          )
        );
      }
    });
  };

  return new Promise((resolve, reject) => {
    runWithCandidate(0, resolve, reject);
  });
}
