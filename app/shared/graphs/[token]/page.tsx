import { notFound } from "next/navigation";
import { getActiveGraphPublication } from "@/lib/publication-queries";
import { PublicGraphViewer } from "@/components/graph/PublicGraphViewer";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function SharedGraphPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const publication = await getActiveGraphPublication(token);
  if (!publication) notFound();

  return <PublicGraphViewer publication={publication} />;
}
