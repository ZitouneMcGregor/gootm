"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { nodeSchema, relationSchema, nodePositionSchema } from "@/lib/validations";
import { ok, fail, zodFieldErrors, type ActionResult } from "@/lib/action-result";
import { addNodeToDefaultGraph, nextNodePosition, nodePositionAt } from "@/lib/graph-helpers";
import { getCurrentUserId } from "@/lib/auth";
import { invalidate, TAG } from "@/lib/cache";
import { z } from "zod";

/** Enregistre les positions des nœuds après déplacement (drag). */
export async function saveNodePositions(
  graphId: string,
  positions: { id: string; positionX: number; positionY: number }[]
): Promise<ActionResult<null>> {
  if (!graphId) return fail("Graphe invalide.");
  const parsed = z.array(nodePositionSchema).safeParse(positions);
  if (!parsed.success) return fail("Positions invalides.");
  try {
    const userId = await getCurrentUserId();
    const owned = await prisma.researchGraph.findFirst({
      where: { id: graphId, userId },
      select: { id: true },
    });
    if (!owned) return fail("Graphe introuvable.");
    await prisma.$transaction(
      parsed.data.map((p) =>
        prisma.researchGraphNode.update({
          where: { graphId_nodeId: { graphId, nodeId: p.id } },
          data: { positionX: p.positionX, positionY: p.positionY },
        })
      )
    );
    invalidate(TAG.graph);
    return ok(null);
  } catch {
    return fail("Impossible d'enregistrer les positions.");
  }
}

export async function createNode(
  _prev: ActionResult<{ id: string }> | null,
  formData: FormData
): Promise<ActionResult<{ id: string }>> {
  const raw = Object.fromEntries(formData.entries());
  const parsed = nodeSchema.safeParse(raw);
  if (!parsed.success) {
    return fail("Vérifie les champs du nœud.", zodFieldErrors(parsed.error));
  }
  try {
    const userId = await getCurrentUserId();
    const pos = await nextNodePosition(userId);
    const node = await prisma.graphNode.create({
      data: {
        label: parsed.data.label,
        type: parsed.data.type,
        description: parsed.data.description,
        positionX: pos.x,
        positionY: pos.y,
        userId,
      },
    });
    await addNodeToDefaultGraph(userId, node.id, pos);
    const graphId = typeof raw.graphId === "string" ? raw.graphId : undefined;
    if (graphId) {
      const graph = await prisma.researchGraph.findFirst({
        where: { id: graphId, userId },
        select: { id: true, isDefault: true, _count: { select: { nodes: true } } },
      });
      if (graph && !graph.isDefault) {
        const graphPosition = nodePositionAt(graph._count.nodes);
        await prisma.researchGraphNode.create({
          data: {
            graphId: graph.id,
            nodeId: node.id,
            positionX: graphPosition.x,
            positionY: graphPosition.y,
          },
        });
      }
    }
    invalidate(TAG.graph);
    revalidatePath("/graph");
    return ok({ id: node.id });
  } catch {
    return fail("Impossible de créer le nœud.");
  }
}

const graphBlockInput = z.object({
  graphId: z.string().min(1),
  label: z.string().trim().min(1, "Le libellé est requis").max(80, "Libellé trop long"),
  description: z.string().trim().max(500, "Description trop longue").optional(),
  positionX: z.number().finite(),
  positionY: z.number().finite(),
  width: z.number().finite().min(120).max(10000),
  height: z.number().finite().min(80).max(10000),
});

/** Crée un bloc rectangulaire connectable à l'endroit dessiné dans le graphe. */
export async function createGraphBlock(input: {
  graphId: string;
  label: string;
  description?: string;
  positionX: number;
  positionY: number;
  width: number;
  height: number;
}): Promise<ActionResult<{ id: string }>> {
  const parsed = graphBlockInput.safeParse(input);
  if (!parsed.success) return fail("Vérifie le libellé et la taille du bloc.");

  try {
    const userId = await getCurrentUserId();
    const [graph, defaultGraph] = await Promise.all([
      prisma.researchGraph.findFirst({ where: { id: parsed.data.graphId, userId } }),
      prisma.researchGraph.findFirst({
        where: { userId, isDefault: true },
        include: { _count: { select: { nodes: true } } },
      }),
    ]);
    if (!graph) return fail("Graphe introuvable.");

    const node = await prisma.$transaction(async (tx) => {
      const created = await tx.graphNode.create({
        data: {
          label: parsed.data.label,
          type: "BLOC",
          description: parsed.data.description || undefined,
          positionX: parsed.data.positionX,
          positionY: parsed.data.positionY,
          width: parsed.data.width,
          height: parsed.data.height,
          userId,
        },
      });

      const memberships = [
        {
          graphId: graph.id,
          nodeId: created.id,
          positionX: parsed.data.positionX,
          positionY: parsed.data.positionY,
        },
      ];
      if (defaultGraph && defaultGraph.id !== graph.id) {
        const fallback = nodePositionAt(defaultGraph._count.nodes);
        memberships.push({
          graphId: defaultGraph.id,
          nodeId: created.id,
          positionX: fallback.x,
          positionY: fallback.y,
        });
      }
      await tx.researchGraphNode.createMany({ data: memberships });
      return created;
    });

    invalidate(TAG.graph);
    revalidatePath("/graph");
    return ok({ id: node.id });
  } catch {
    return fail("Impossible de créer le bloc.");
  }
}

const researchGraphInput = z.object({
  name: z.string().trim().min(1, "Le nom est requis").max(80, "Nom trop long"),
  nodeIds: z.array(z.string().min(1)).max(500).default([]),
});

export async function createResearchGraph(input: {
  name: string;
  nodeIds: string[];
}): Promise<ActionResult<{ id: string }>> {
  const parsed = researchGraphInput.safeParse(input);
  if (!parsed.success) return fail("Vérifie le nom et les nœuds du graphe.");
  try {
    const userId = await getCurrentUserId();
    // On ne garde que les nœuds appartenant à l'utilisateur.
    const owned = await prisma.graphNode.findMany({
      where: { userId, id: { in: [...new Set(parsed.data.nodeIds)] } },
      select: { id: true },
    });
    const nodeIds = owned.map((n) => n.id);
    const graph = await prisma.researchGraph.create({
      data: {
        name: parsed.data.name,
        userId,
        nodes: {
          create: nodeIds.map((nodeId, index) => {
            const position = nodePositionAt(index);
            return { nodeId, positionX: position.x, positionY: position.y };
          }),
        },
      },
    });
    invalidate(TAG.graph);
    revalidatePath("/graph");
    return ok({ id: graph.id });
  } catch {
    return fail("Impossible de créer le graphe.");
  }
}

export async function updateResearchGraph(input: {
  id: string;
  name: string;
  nodeIds: string[];
}): Promise<ActionResult<null>> {
  const parsed = researchGraphInput.safeParse(input);
  if (!input.id || !parsed.success) return fail("Graphe invalide.");
  try {
    const userId = await getCurrentUserId();
    const graph = await prisma.researchGraph.findFirst({
      where: { id: input.id, userId },
      include: { nodes: { select: { nodeId: true } } },
    });
    if (!graph || graph.isDefault) return fail("La vue complète ne peut pas être modifiée.");

    const owned = await prisma.graphNode.findMany({
      where: { userId, id: { in: [...new Set(parsed.data.nodeIds)] } },
      select: { id: true },
    });
    const nodeIds = owned.map((n) => n.id);
    const currentIds = new Set(graph.nodes.map((membership) => membership.nodeId));
    const addedIds = nodeIds.filter((id) => !currentIds.has(id));
    await prisma.$transaction([
      prisma.researchGraph.update({
        where: { id: graph.id },
        data: { name: parsed.data.name },
      }),
      prisma.researchGraphNode.deleteMany({
        where: { graphId: graph.id, nodeId: { notIn: nodeIds } },
      }),
      prisma.researchGraphNode.createMany({
        data: addedIds.map((nodeId, offset) => {
          const position = nodePositionAt(graph.nodes.length + offset);
          return {
            graphId: graph.id,
            nodeId,
            positionX: position.x,
            positionY: position.y,
          };
        }),
        skipDuplicates: true,
      }),
    ]);
    invalidate(TAG.graph);
    revalidatePath("/graph");
    return ok(null);
  } catch {
    return fail("Impossible de mettre à jour le graphe.");
  }
}

export async function deleteResearchGraph(id: string): Promise<ActionResult<{ id: string }>> {
  try {
    const userId = await getCurrentUserId();
    const graph = await prisma.researchGraph.findFirst({ where: { id, userId } });
    if (!graph || graph.isDefault) return fail("Ce graphe ne peut pas être supprimé.");
    await prisma.researchGraph.delete({ where: { id } });
    const fallback = await prisma.researchGraph.findFirst({
      where: { userId },
      orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
      select: { id: true },
    });
    if (!fallback) return fail("Aucun graphe disponible.");
    invalidate(TAG.graph);
    revalidatePath("/graph");
    return ok({ id: fallback.id });
  } catch {
    return fail("Impossible de supprimer le graphe.");
  }
}

export async function deleteNode(id: string): Promise<ActionResult<null>> {
  try {
    const userId = await getCurrentUserId();
    const node = await prisma.graphNode.findFirst({ where: { id, userId } });
    if (!node) return fail("Nœud introuvable.");
    if (node.companyId || node.themeId) {
      return fail("Ce nœud est lié à une entreprise ou un thème : supprime l'entité elle-même.");
    }
    await prisma.graphNode.delete({ where: { id } });
    invalidate(TAG.graph);
    revalidatePath("/graph");
    return ok(null);
  } catch {
    return fail("Impossible de supprimer le nœud.");
  }
}

export async function createRelation(
  _prev: ActionResult<{ id: string }> | null,
  formData: FormData
): Promise<ActionResult<{ id: string }>> {
  const raw = Object.fromEntries(formData.entries());
  const parsed = relationSchema.safeParse(raw);
  if (!parsed.success) {
    return fail("Vérifie la relation.", zodFieldErrors(parsed.error));
  }
  try {
    const userId = await getCurrentUserId();
    if (!(await ownsBothNodes(userId, parsed.data.sourceNodeId, parsed.data.targetNodeId))) {
      return fail("Nœuds introuvables.");
    }
    const relation = await prisma.relation.create({ data: { ...parsed.data, userId } });
    invalidate(TAG.graph);
    revalidatePath("/graph");
    revalidatePath("/companies");
    revalidatePath("/themes");
    return ok({ id: relation.id });
  } catch {
    return fail("Impossible de créer la relation.");
  }
}

/** Vérifie que les deux nœuds d'une relation appartiennent bien à l'utilisateur. */
async function ownsBothNodes(userId: string, sourceNodeId: string, targetNodeId: string) {
  const count = await prisma.graphNode.count({
    where: { userId, id: { in: [sourceNodeId, targetNodeId] } },
  });
  return count === 2;
}

/** Variante directe (utilisée par le drag « connect » de React Flow). */
export async function createRelationDirect(input: {
  sourceNodeId: string;
  targetNodeId: string;
  type?: string;
  strength?: string;
  description?: string;
}): Promise<ActionResult<{ id: string }>> {
  const parsed = relationSchema.safeParse(input);
  if (!parsed.success) {
    return fail("Relation invalide.", zodFieldErrors(parsed.error));
  }
  try {
    const userId = await getCurrentUserId();
    if (!(await ownsBothNodes(userId, parsed.data.sourceNodeId, parsed.data.targetNodeId))) {
      return fail("Nœuds introuvables.");
    }
    const relation = await prisma.relation.create({ data: { ...parsed.data, userId } });
    invalidate(TAG.graph);
    revalidatePath("/graph");
    return ok({ id: relation.id });
  } catch {
    return fail("Impossible de créer la relation.");
  }
}

export async function deleteRelation(id: string): Promise<ActionResult<null>> {
  try {
    const userId = await getCurrentUserId();
    const deleted = await prisma.relation.deleteMany({ where: { id, userId } });
    if (deleted.count === 0) return fail("Relation introuvable.");
    invalidate(TAG.graph);
    revalidatePath("/graph");
    revalidatePath("/companies");
    revalidatePath("/themes");
    return ok(null);
  } catch {
    return fail("Impossible de supprimer la relation.");
  }
}
