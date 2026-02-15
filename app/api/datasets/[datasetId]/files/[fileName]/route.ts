import { NextResponse } from "next/server";

import { previewDatasetFile } from "@/lib/datasets";

interface PreviewRouteProps {
  params: Promise<{
    datasetId: string;
    fileName: string;
  }>;
}

export async function GET(request: Request, context: PreviewRouteProps) {
  try {
    const { datasetId, fileName } = await context.params;
    const decodedFileName = decodeURIComponent(fileName);

    const url = new URL(request.url);
    const rowsParam = Number(url.searchParams.get("rows") ?? "12");
    const rows =
      Number.isFinite(rowsParam) && rowsParam > 0
        ? Math.min(Math.round(rowsParam), 200)
        : 12;

    const payload = await previewDatasetFile(datasetId, decodedFileName, rows);
    return NextResponse.json(payload);
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Unable to load file preview."
      },
      { status: 400 }
    );
  }
}
