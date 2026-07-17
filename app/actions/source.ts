"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { sourceSchema } from "@/lib/validations";
import { ok, fail, zodFieldErrors, type ActionResult } from "@/lib/action-result";
import { getCurrentUserId } from "@/lib/auth";
import { invalidate, TAG } from "@/lib/cache";
import { getVisibleCompany, isNoteOwnedByUser, isThemeOwnedByUser } from "@/lib/ownership";

function parseForm(formData: FormData) {
  const raw = Object.fromEntries(formData.entries());
  return sourceSchema.safeParse(raw);
}

function revalidateFor(data: { companyId?: string; themeId?: string; noteId?: string }) {
  invalidate(TAG.sources);
  revalidatePath("/");
  if (data.companyId) revalidatePath(`/companies/${data.companyId}`);
  if (data.themeId) revalidatePath(`/themes/${data.themeId}`);
  if (data.noteId) revalidatePath(`/notes/${data.noteId}`);
}

async function sourceTargetError(
  userId: string,
  data: { companyId?: string; themeId?: string; noteId?: string }
): Promise<string | null> {
  const [company, themeOwned, noteOwned] = await Promise.all([
    data.companyId ? getVisibleCompany(userId, data.companyId) : null,
    data.themeId ? isThemeOwnedByUser(userId, data.themeId) : true,
    data.noteId ? isNoteOwnedByUser(userId, data.noteId) : true,
  ]);
  if (data.companyId && !company) return "Entreprise introuvable.";
  if (!themeOwned) return "Thème introuvable.";
  if (!noteOwned) return "Note introuvable.";
  return null;
}

export async function createSource(
  _prev: ActionResult<{ id: string }> | null,
  formData: FormData
): Promise<ActionResult<{ id: string }>> {
  const parsed = parseForm(formData);
  if (!parsed.success) {
    return fail("Vérifie les champs de la source.", zodFieldErrors(parsed.error));
  }
  try {
    const userId = await getCurrentUserId();
    const targetError = await sourceTargetError(userId, parsed.data);
    if (targetError) return fail(targetError);
    const source = await prisma.source.create({ data: { ...parsed.data, userId } });
    revalidateFor(parsed.data);
    return ok({ id: source.id });
  } catch {
    return fail("Impossible d'enregistrer la source.");
  }
}

export async function updateSource(
  id: string,
  _prev: ActionResult<{ id: string }> | null,
  formData: FormData
): Promise<ActionResult<{ id: string }>> {
  const parsed = parseForm(formData);
  if (!parsed.success) {
    return fail("Vérifie les champs de la source.", zodFieldErrors(parsed.error));
  }
  try {
    const userId = await getCurrentUserId();
    const owned = await prisma.source.findFirst({
      where: { id, userId },
      select: { id: true, companyId: true, themeId: true, noteId: true },
    });
    if (!owned) return fail("Source introuvable.");
    const targetError = await sourceTargetError(userId, parsed.data);
    if (targetError) return fail(targetError);
    const source = await prisma.source.update({
      where: { id },
      data: {
        ...parsed.data,
        companyId: formData.has("companyId") ? (parsed.data.companyId ?? null) : undefined,
        themeId: formData.has("themeId") ? (parsed.data.themeId ?? null) : undefined,
        noteId: formData.has("noteId") ? (parsed.data.noteId ?? null) : undefined,
      },
    });
    revalidateFor({
      companyId: owned.companyId ?? undefined,
      themeId: owned.themeId ?? undefined,
      noteId: owned.noteId ?? undefined,
    });
    revalidateFor(parsed.data);
    return ok({ id: source.id });
  } catch {
    return fail("Impossible de mettre à jour la source.");
  }
}

export async function deleteSource(id: string): Promise<ActionResult<null>> {
  try {
    const userId = await getCurrentUserId();
    const source = await prisma.source.findFirst({ where: { id, userId } });
    if (!source) return fail("Source introuvable.");
    await prisma.source.delete({ where: { id } });
    revalidateFor({
      companyId: source.companyId ?? undefined,
      themeId: source.themeId ?? undefined,
      noteId: source.noteId ?? undefined,
    });
    return ok(null);
  } catch {
    return fail("Impossible de supprimer la source.");
  }
}
