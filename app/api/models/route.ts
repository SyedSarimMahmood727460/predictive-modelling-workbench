import { NextResponse } from "next/server";

import { DEFAULT_RUN_CONFIG, MODEL_SPECS } from "@/lib/model-config";

export async function GET() {
  return NextResponse.json({
    models: MODEL_SPECS,
    runConfigDefaults: DEFAULT_RUN_CONFIG,
    count: MODEL_SPECS.length
  });
}
