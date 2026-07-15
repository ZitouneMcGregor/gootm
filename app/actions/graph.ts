"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { nodeSchema, relationSchema, nodePositionSchema } from "@/lib/validations";
import { ok, fail, zodFieldErrors, type ActionResult } from "@/lib/action-result";
import { addNodeToDefaultGraph, nextNodePosition, nodePositionAt } from "@/lib/graph-helpers";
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
    await prisma.$transaction(
      parsed.data.map((p) =>
        prisma.researchGraphNode.update({
          where: { graphId_nodeId: { graphId, nodeId: p.id } },
          data: { positionX: p.positionX, positionY: p.positionY },
        })
      )
    );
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
    const pos = await nextNodePosition();
    const node = await prisma.graphNode.create({
      data: {
        label: parsed.data.label,
        type: parsed.data.type,
        description: parsed.data.description,
        positionX: pos.x,
        positionY: pos.y,
      },
    });
    await addNodeToDefaultGraph(node.id, pos);
    const graphId = typeof raw.graphId === "string" ? raw.graphId : undefined;
    if (graphId) {
      const graph = await prisma.researchGraph.findUnique({
        where: { id: graphId },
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
    const [graph, defaultGraph] = await Promise.all([
      prisma.researchGraph.findUnique({ where: { id: parsed.data.graphId } }),
      prisma.researchGraph.findFirst({
        where: { isDefault: true },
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
    const nodeIds = [...new Set(parsed.data.nodeIds)];
    const graph = await prisma.researchGraph.create({
      data: {
        name: parsed.data.name,
        nodes: {
          create: nodeIds.map((nodeId, index) => {
            const position = nodePositionAt(index);
            return { nodeId, positionX: position.x, positionY: position.y };
          }),
        },
      },
    });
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
    const graph = await prisma.researchGraph.findUnique({
      where: { id: input.id },
      include: { nodes: { select: { nodeId: true } } },
    });
    if (!graph || graph.isDefault) return fail("La vue complète ne peut pas être modifiée.");

    const nodeIds = [...new Set(parsed.data.nodeIds)];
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
    revalidatePath("/graph");
    return ok(null);
  } catch {
    return fail("Impossible de mettre à jour le graphe.");
  }
}

export async function deleteResearchGraph(id: string): Promise<ActionResult<{ id: string }>> {
  try {
    const graph = await prisma.researchGraph.findUnique({ where: { id } });
    if (!graph || graph.isDefault) return fail("Ce graphe ne peut pas être supprimé.");
    await prisma.researchGraph.delete({ where: { id } });
    const fallback = await prisma.researchGraph.findFirst({
      orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
      select: { id: true },
    });
    if (!fallback) return fail("Aucun graphe disponible.");
    revalidatePath("/graph");
    return ok({ id: fallback.id });
  } catch {
    return fail("Impossible de supprimer le graphe.");
  }
}

export async function deleteNode(id: string): Promise<ActionResult<null>> {
  try {
    const node = await prisma.graphNode.findUnique({ where: { id } });
    if (!node) return fail("Nœud introuvable.");
    if (node.companyId || node.themeId) {
      return fail("Ce nœud est lié à une entreprise ou un thème : supprime l'entité elle-même.");
    }
    await prisma.graphNode.delete({ where: { id } });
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
    const relation = await prisma.relation.create({ data: parsed.data });
    revalidatePath("/graph");
    revalidatePath("/companies");
    revalidatePath("/themes");
    return ok({ id: relation.id });
  } catch {
    return fail("Impossible de créer la relation.");
  }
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
    const relation = await prisma.relation.create({ data: parsed.data });
    revalidatePath("/graph");
    return ok({ id: relation.id });
  } catch {
    return fail("Impossible de créer la relation.");
  }
}

export async function deleteRelation(id: string): Promise<ActionResult<null>> {
  try {
    await prisma.relation.delete({ where: { id } });
    revalidatePath("/graph");
    revalidatePath("/companies");
    revalidatePath("/themes");
    return ok(null);
  } catch {
    return fail("Impossible de supprimer la relation.");
  }
}
