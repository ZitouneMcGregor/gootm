"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { sourceSchema } from "@/lib/validations";
import { ok, fail, zodFieldErrors, type ActionResult } from "@/lib/action-result";

function parseForm(formData: FormData) {
  const raw = Object.fromEntries(formData.entries());
  return sourceSchema.safeParse(raw);
}

function revalidateFor(data: { companyId?: string; themeId?: string; noteId?: string }) {
  revalidatePath("/");
  if (data.companyId) revalidatePath(`/companies/${data.companyId}`);
  if (data.themeId) revalidatePath(`/themes/${data.themeId}`);
  if (data.noteId) revalidatePath(`/notes/${data.noteId}`);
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
    const source = await prisma.source.create({ data: parsed.data });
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
    const source = await prisma.source.update({ where: { id }, data: parsed.data });
    revalidateFor(parsed.data);
    return ok({ id: source.id });
  } catch {
    return fail("Impossible de mettre à jour la source.");
  }
}

export async function deleteSource(id: string): Promise<ActionResult<null>> {
  try {
    const source = await prisma.source.delete({ where: { id } });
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
