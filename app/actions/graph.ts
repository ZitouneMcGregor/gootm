"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { nodeSchema, relationSchema, nodePositionSchema } from "@/lib/validations";
import { ok, fail, zodFieldErrors, type ActionResult } from "@/lib/action-result";
import { nextNodePosition } from "@/lib/graph-helpers";
import { z } from "zod";

/** Enregistre les positions des nœuds après déplacement (drag). */
export async function saveNodePositions(
  positions: { id: string; positionX: number; positionY: number }[]
): Promise<ActionResult<null>> {
  const parsed = z.array(nodePositionSchema).safeParse(positions);
  if (!parsed.success) return fail("Positions invalides.");
  try {
    await prisma.$transaction(
      parsed.data.map((p) =>
        prisma.graphNode.update({
          where: { id: p.id },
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
    revalidatePath("/graph");
    return ok({ id: node.id });
  } catch {
    return fail("Impossible de créer le nœud.");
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
