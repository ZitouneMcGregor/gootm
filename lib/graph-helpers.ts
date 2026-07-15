import { prisma } from "./prisma";

export function nodePositionAt(index: number): { x: number; y: number } {
  const cols = 5;
  const spacingX = 240;
  const spacingY = 170;
  const col = index % cols;
  const row = Math.floor(index / cols);
  const offset = row % 2 === 0 ? 0 : spacingX / 2;
  return { x: col * spacingX + offset, y: row * spacingY };
}

/**
 * Calcule une position initiale « cohérente » pour un nouveau nœud :
 * une grille en spirale douce autour du centre, sans algorithme complexe.
 */
export async function nextNodePosition(): Promise<{ x: number; y: number }> {
  const count = await prisma.graphNode.count();
  return nodePositionAt(count);
}

/** Ajoute un nouveau nœud à la vue complète créée par la migration. */
export async function addNodeToDefaultGraph(
  nodeId: string,
  position: { x: number; y: number }
): Promise<void> {
  const graph = await prisma.researchGraph.findFirst({
    where: { isDefault: true },
    select: { id: true },
  });
  if (!graph) return;
  await prisma.researchGraphNode.upsert({
    where: { graphId_nodeId: { graphId: graph.id, nodeId } },
    create: {
      graphId: graph.id,
      nodeId,
      positionX: position.x,
      positionY: position.y,
    },
    update: {},
  });
}
