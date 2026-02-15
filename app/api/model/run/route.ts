import { NextResponse } from "next/server";

import {
  getModelSpec,
  sanitizeModelParams,
  sanitizeRunConfig
} from "@/lib/model-config";
import { DATASET_ID } from "@/lib/datasets";
import { runSelectedModel } from "@/lib/model-runner";

export const runtime = "nodejs";

interface RunModelRequest {
  modelId?: unknown;
  params?: unknown;
  runConfig?: unknown;
  datasetId?: unknown;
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
    const result = await runSelectedModel(modelId, params, runConfig, datasetId);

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
