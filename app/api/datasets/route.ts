import { NextResponse } from "next/server";

import { getDatasetSummaries } from "@/lib/datasets";

export async function GET() {
  return NextResponse.json({
    datasets: getDatasetSummaries()
  });
}
