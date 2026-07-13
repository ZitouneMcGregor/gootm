import { prisma } from "./prisma";

/**
 * Calcule une position initiale « cohérente » pour un nouveau nœud :
 * une grille en spirale douce autour du centre, sans algorithme complexe.
 */
export async function nextNodePosition(): Promise<{ x: number; y: number }> {
  const count = await prisma.graphNode.count();
  const cols = 5;
  const spacingX = 240;
  const spacingY = 170;
  const col = count % cols;
  const row = Math.floor(count / cols);
  // Léger décalage en quinconce pour éviter l'alignement trop rigide.
  const offset = row % 2 === 0 ? 0 : spacingX / 2;
  return {
    x: col * spacingX + offset,
    y: row * spacingY,
  };
}
