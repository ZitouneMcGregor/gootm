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
export async function nextNodePosition(userId: string): Promise<{ x: number; y: number }> {
  const count = await prisma.graphNode.count({ where: { userId } });
  return nodePositionAt(count);
}

/**
 * Ajoute un nouveau nœud à la vue complète de l'utilisateur.
 * La vue par défaut est créée à la volée si elle n'existe pas encore.
 */
export async function addNodeToDefaultGraph(
  userId: string,
  nodeId: string,
  position: { x: number; y: number }
): Promise<void> {
  const graph = await getOrCreateDefaultGraph(userId);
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

/** Récupère (ou crée) la vue complète « par défaut » de l'utilisateur. */
export async function getOrCreateDefaultGraph(userId: string): Promise<{ id: string }> {
  const existing = await prisma.researchGraph.findFirst({
    where: { userId, isDefault: true },
    select: { id: true },
  });
  if (existing) return existing;
  return prisma.researchGraph.create({
    data: { name: "Vue complète", isDefault: true, userId },
    select: { id: true },
  });
}
