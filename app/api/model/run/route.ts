import { NextResponse } from "next/server";

import {
  getModelSpec,
  sanitizeModelParams,
  sanitizeRunConfig
} from "@/lib/model-config";
import { DATASET_ID } from "@/lib/datasets";
import { runSelectedModel } from "@/lib/model-runner";
import { ModelRunResult } from "@/lib/types";

export const runtime = "nodejs";

interface RunModelRequest {
  modelId?: unknown;
  params?: unknown;
  runConfig?: unknown;
  datasetId?: unknown;
}

function getBackendBaseUrl(): string {
  const url = process.env.MODEL_API_URL?.trim();
  return url ? url.replace(/\/+$/, "") : "";
}

function extractErrorMessage(payload: unknown, fallback: string): string {
  if (payload && typeof payload === "object") {
    if (
      "error" in payload &&
      typeof (payload as { error?: unknown }).error === "string"
    ) {
      return (payload as { error: string }).error;
    }
    if (
      "detail" in payload &&
      typeof (payload as { detail?: unknown }).detail === "string"
    ) {
      return (payload as { detail: string }).detail;
    }
  }
  return fallback;
}

async function runViaBackendApi(
  modelId: string,
  params: Record<string, number | boolean>,
  runConfig: ReturnType<typeof sanitizeRunConfig>,
  datasetId: string
): Promise<ModelRunResult> {
  const backendBaseUrl = getBackendBaseUrl();
  const endpoint = `${backendBaseUrl}/run`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 120_000);

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        modelId,
        params,
        runConfig,
        datasetId
      }),
      signal: controller.signal,
      cache: "no-store"
    });

    const raw = await response.text();
    let payload: unknown = null;
    try {
      payload = raw ? (JSON.parse(raw) as unknown) : null;
    } catch {
      payload = null;
    }

    if (!response.ok) {
      const fallback = raw || `Backend request failed with status ${response.status}.`;
      throw new Error(extractErrorMessage(payload, fallback));
    }

    if (payload && typeof payload === "object" && "result" in payload) {
      return (payload as { result: ModelRunResult }).result;
    }

    if (
      payload &&
      typeof payload === "object" &&
      "metrics" in payload &&
      "dataset" in payload &&
      "model" in payload
    ) {
      return payload as ModelRunResult;
    }

    throw new Error(
      "Backend response did not include a valid model result payload."
    );
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error("Model API timed out while processing the request.");
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as RunModelRequest;
    const modelId = typeof body.modelId === "string" ? body.modelId : "";
    if (!modelId) {
      return NextResponse.json(
        { error: "modelId is required." },
        { status: 400 }
      );
    }

    const modelSpec = getModelSpec(modelId);
    if (!modelSpec) {
      return NextResponse.json(
        { error: `Unsupported model '${modelId}'.` },
        { status: 400 }
      );
    }

    const datasetId =
      typeof body.datasetId === "string" && body.datasetId.trim()
        ? body.datasetId.trim()
        : DATASET_ID;
    const params = sanitizeModelParams(modelId, body.params);
    const runConfig = sanitizeRunConfig(body.runConfig);
    const backendBaseUrl = getBackendBaseUrl();

    const result = backendBaseUrl
      ? await runViaBackendApi(modelId, params, runConfig, datasetId)
      : await runSelectedModel(modelId, params, runConfig, datasetId);

    return NextResponse.json({ result });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Model run failed with unknown error."
      },
      { status: 500 }
    );
  }
}
