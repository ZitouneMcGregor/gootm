import { notFound } from "next/navigation";
import { getTheme, getRelationsForTheme, getNodeOptions } from "@/lib/queries";
import { ThemeDetail } from "@/components/themes/ThemeDetail";

export const dynamic = "force-dynamic";

export default async function ThemePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [theme, relations, nodes] = await Promise.all([
    getTheme(id),
    getRelationsForTheme(id),
    getNodeOptions(),
  ]);
  if (!theme) notFound();

  const themeNodeId = theme.graphNodes[0]?.id;

  return (
    <ThemeDetail theme={theme} relations={relations} nodes={nodes} themeNodeId={themeNodeId} />
  );
}
