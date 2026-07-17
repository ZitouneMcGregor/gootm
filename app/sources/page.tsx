import { SourceLibrary } from "@/components/sources/SourceLibrary";
import { getSourceLibrary, type SourceLibraryFilters } from "@/lib/source-queries";

export const dynamic = "force-dynamic";

export default async function SourcesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const first = (value: string | string[] | undefined) =>
    typeof value === "string" ? value : value?.[0];
  const filters: SourceLibraryFilters = {
    q: first(params.q),
    type: first(params.type),
    confidence: first(params.confidence),
  };
  const library = await getSourceLibrary(filters);

  return <SourceLibrary {...library} />;
}
