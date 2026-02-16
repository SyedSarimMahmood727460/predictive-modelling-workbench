import { redirect } from "next/navigation";

interface DatasetDetailRedirectProps {
  params: Promise<{
    datasetId: string;
  }>;
}

export default async function DatasetDetailRedirect({ params }: DatasetDetailRedirectProps) {
  const { datasetId } = await params;
  redirect(`/database/${datasetId}`);
}
