import { NextResponse } from "next/server";

import { listDatasetFiles } from "@/lib/datasets";

interface FilesRouteProps {
  params: Promise<{
    datasetId: string;
  }>;
}

export async function GET(_request: Request, context: FilesRouteProps) {
  try {
    const { datasetId } = await context.params;
    const files = await listDatasetFiles(datasetId);
    return NextResponse.json({
      datasetId,
      files
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Unable to list dataset files."
      },
      { status: 400 }
    );
  }
}
