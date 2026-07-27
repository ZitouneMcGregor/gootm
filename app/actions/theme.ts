"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { themeSchema } from "@/lib/validations";
import { ok, fail, zodFieldErrors, type ActionResult } from "@/lib/action-result";
import { slugify } from "@/lib/utils";
import { addNodeToDefaultGraph, nextNodePosition } from "@/lib/graph-helpers";
import { getCurrentUserId } from "@/lib/auth";
import { invalidate, TAG } from "@/lib/cache";
import { deleteObject } from "@/lib/storage";

function invalidateThemes() {
  invalidate(TAG.themes, TAG.notes, TAG.graph);
}

async function uniqueSlug(userId: string, name: string, excludeId?: string): Promise<string> {
  const base = slugify(name) || "theme";
  let slug = base;
  let i = 2;
  while (true) {
    const existing = await prisma.theme.findFirst({ where: { userId, slug } });
    if (!existing || existing.id === excludeId) return slug;
    slug = `${base}-${i++}`;
  }
}

function parseForm(formData: FormData) {
  const raw = Object.fromEntries(formData.entries());
  return themeSchema.safeParse(raw);
}

export async function createTheme(
  _prev: ActionResult<{ id: string }> | null,
  formData: FormData
): Promise<ActionResult<{ id: string }>> {
  const parsed = parseForm(formData);
  if (!parsed.success) {
    return fail("Vérifie les champs du formulaire.", zodFieldErrors(parsed.error));
  }
  try {
    const userId = await getCurrentUserId();
    const slug = await uniqueSlug(userId, parsed.data.name);
    const theme = await prisma.theme.create({ data: { ...parsed.data, slug, userId } });
    const pos = await nextNodePosition(userId);
    const graphNode = await prisma.graphNode.create({
      data: {
        label: theme.name,
        type: "THEME",
        themeId: theme.id,
        description: theme.description,
        positionX: pos.x,
        positionY: pos.y,
        userId,
      },
    });
    await addNodeToDefaultGraph(userId, graphNode.id, pos);
    invalidateThemes();
    revalidatePath("/themes");
    revalidatePath("/graph");
    revalidatePath("/");
    return ok({ id: theme.id });
  } catch {
    return fail("Impossible de créer le thème.");
  }
}

export async function updateTheme(
  id: string,
  _prev: ActionResult<{ id: string }> | null,
  formData: FormData
): Promise<ActionResult<{ id: string }>> {
  const parsed = parseForm(formData);
  if (!parsed.success) {
    return fail("Vérifie les champs du formulaire.", zodFieldErrors(parsed.error));
  }
  try {
    const userId = await getCurrentUserId();
    const owned = await prisma.theme.findFirst({ where: { id, userId }, select: { id: true } });
    if (!owned) return fail("Thème introuvable.");
    const slug = await uniqueSlug(userId, parsed.data.name, id);
    const theme = await prisma.theme.update({ where: { id }, data: { ...parsed.data, slug } });
    await prisma.graphNode.updateMany({ where: { themeId: id }, data: { label: theme.name } });
    invalidateThemes();
    revalidatePath("/themes");
    revalidatePath(`/themes/${id}`);
    revalidatePath("/graph");
    revalidatePath("/");
    return ok({ id: theme.id });
  } catch {
    return fail("Impossible de mettre à jour le thème.");
  }
}

/** Mise à jour partielle d'un champ Markdown de la fiche thème. */
export async function updateThemeField(
  id: string,
  field: string,
  value: string
): Promise<ActionResult<null>> {
  const allowed = new Set([
    "mainHypothesis",
    "whyItMatters",
    "beneficiaries",
    "losers",
    "bottlenecks",
    "bullArguments",
    "bearArguments",
    "openQuestions",
  ]);
  if (!allowed.has(field)) return fail("Champ non autorisé.");
  try {
    const userId = await getCurrentUserId();
    const updated = await prisma.theme.updateMany({
      where: { id, userId },
      data: { [field]: value },
    });
    if (updated.count === 0) return fail("Thème introuvable.");
    invalidateThemes();
    revalidatePath(`/themes/${id}`);
    return ok(null);
  } catch {
    return fail("Impossible d'enregistrer.");
  }
}

export async function deleteTheme(id: string): Promise<ActionResult<null>> {
  try {
    const userId = await getCurrentUserId();
    const attachments = await prisma.attachment.findMany({
      where: { themeId: id, userId },
      select: { id: true, key: true },
    });
    const deleted = await prisma.theme.deleteMany({ where: { id, userId } });
    if (deleted.count === 0) return fail("Thème introuvable.");
    if (attachments.length) {
      await prisma.attachment.deleteMany({
        where: { userId, id: { in: attachments.map((attachment) => attachment.id) } },
      });
      await Promise.allSettled(attachments.map((attachment) => deleteObject(attachment.key)));
      invalidate(TAG.storage);
    }
    invalidateThemes();
    revalidatePath("/themes");
    revalidatePath("/graph");
    revalidatePath("/");
  } catch {
    return fail("Impossible de supprimer le thème.");
  }
  redirect("/themes");
}
