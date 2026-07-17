"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/auth";
import { ok, fail, type ActionResult } from "@/lib/action-result";
import type { GraphPublicationSnapshot } from "@/lib/publication-queries";

const graphIdSchema = z.string().trim().min(1).max(200);

export interface GraphPublicationStatus {
  active: boolean;
  token: string | null;
  version: number | null;
  publishedAt: string | null;
  updatedAt: string | null;
}

function newToken(): string {
  return randomBytes(24).toString("base64url");
}

async function getOwnedGraph(userId: string, graphId: string) {
  return prisma.researchGraph.findFirst({
    where: { id: graphId, userId },
    select: { id: true, name: true },
  });
}

async function buildSnapshot(userId: string, graphId: string): Promise<GraphPublicationSnapshot> {
  const memberships = await prisma.researchGraphNode.findMany({
    where: { graphId, graph: { userId }, node: { userId } },
    orderBy: { nodeId: "asc" },
    select: {
      nodeId: true,
      positionX: true,
      positionY: true,
      node: {
        select: {
          label: true,
          type: true,
          description: true,
          width: true,
          height: true,
        },
      },
    },
  });

  // Les identifiants internes des entités ne quittent pas le serveur.
  const publicIdByNodeId = new Map(
    memberships.map((membership, index) => [membership.nodeId, `n${index + 1}`])
  );
  const nodeIds = [...publicIdByNodeId.keys()];
  const dbRelations = nodeIds.length
    ? await prisma.relation.findMany({
        where: {
          userId,
          sourceNodeId: { in: nodeIds },
          targetNodeId: { in: nodeIds },
        },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        select: {
          type: true,
          strength: true,
          description: true,
          sourceNodeId: true,
          targetNodeId: true,
        },
      })
    : [];

  return {
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    nodes: memberships.map((membership) => ({
      id: publicIdByNodeId.get(membership.nodeId)!,
      label: membership.node.label,
      type: membership.node.type,
      description: membership.node.description,
      positionX: membership.positionX,
      positionY: membership.positionY,
      width: membership.node.width,
      height: membership.node.height,
    })),
    relations: dbRelations.map((relation, index) => ({
      id: `r${index + 1}`,
      type: relation.type,
      strength: relation.strength,
      description: relation.description,
      sourceNodeId: publicIdByNodeId.get(relation.sourceNodeId)!,
      targetNodeId: publicIdByNodeId.get(relation.targetNodeId)!,
    })),
  };
}

function statusOf(
  publication: {
    token: string;
    isActive: boolean;
    version: number;
    publishedAt: Date;
    updatedAt: Date;
  } | null
): GraphPublicationStatus {
  return {
    active: publication?.isActive ?? false,
    token: publication?.isActive ? publication.token : null,
    version: publication?.version ?? null,
    publishedAt: publication?.publishedAt.toISOString() ?? null,
    updatedAt: publication?.updatedAt.toISOString() ?? null,
  };
}

export async function getGraphPublicationStatus(
  graphId: string
): Promise<ActionResult<GraphPublicationStatus>> {
  const parsed = graphIdSchema.safeParse(graphId);
  if (!parsed.success) return fail("Graphe invalide.");

  try {
    const userId = await getCurrentUserId();
    if (!(await getOwnedGraph(userId, parsed.data))) return fail("Graphe introuvable.");
    const publication = await prisma.graphPublication.findUnique({
      where: { userId_graphId: { userId, graphId: parsed.data } },
    });
    return ok(statusOf(publication));
  } catch {
    return fail("Impossible de vérifier le partage.");
  }
}

/** Publie le graphe ou remplace le snapshot d'un partage existant. */
export async function publishGraphPublication(
  graphId: string
): Promise<ActionResult<GraphPublicationStatus>> {
  const parsed = graphIdSchema.safeParse(graphId);
  if (!parsed.success) return fail("Graphe invalide.");

  try {
    const userId = await getCurrentUserId();
    const graph = await getOwnedGraph(userId, parsed.data);
    if (!graph) return fail("Graphe introuvable.");

    const snapshot = await buildSnapshot(userId, graph.id);
    const existing = await prisma.graphPublication.findUnique({
      where: { userId_graphId: { userId, graphId: graph.id } },
    });
    const publication = existing
      ? await prisma.graphPublication.update({
          where: { id: existing.id },
          data: {
            title: graph.name,
            snapshot: snapshot as Prisma.InputJsonValue,
            token: existing.isActive ? existing.token : newToken(),
            isActive: true,
            version: { increment: 1 },
            publishedAt: existing.isActive ? existing.publishedAt : new Date(),
          },
        })
      : await prisma.graphPublication.create({
          data: {
            token: newToken(),
            title: graph.name,
            snapshot: snapshot as Prisma.InputJsonValue,
            userId,
            graphId: graph.id,
          },
        });

    revalidatePath(`/shared/graphs/${publication.token}`);
    return ok(statusOf(publication));
  } catch {
    return fail("Impossible de publier le graphe.");
  }
}

export async function revokeGraphPublication(
  graphId: string
): Promise<ActionResult<GraphPublicationStatus>> {
  const parsed = graphIdSchema.safeParse(graphId);
  if (!parsed.success) return fail("Graphe invalide.");

  try {
    const userId = await getCurrentUserId();
    if (!(await getOwnedGraph(userId, parsed.data))) return fail("Graphe introuvable.");
    const publication = await prisma.graphPublication.findUnique({
      where: { userId_graphId: { userId, graphId: parsed.data } },
    });
    if (!publication?.isActive) return fail("Aucun partage actif.");

    const revoked = await prisma.graphPublication.updateMany({
      where: { id: publication.id, userId, graphId: parsed.data, isActive: true },
      data: { isActive: false },
    });
    if (revoked.count !== 1) return fail("Aucun partage actif.");

    revalidatePath(`/shared/graphs/${publication.token}`);
    return ok({
      active: false,
      token: null,
      version: publication.version,
      publishedAt: publication.publishedAt.toISOString(),
      updatedAt: new Date().toISOString(),
    });
  } catch {
    return fail("Impossible de désactiver le partage.");
  }
}
