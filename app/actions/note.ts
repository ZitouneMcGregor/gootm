"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { noteSchema } from "@/lib/validations";
import { ok, fail, zodFieldErrors, type ActionResult } from "@/lib/action-result";

/** Normalise une liste de noms de tags et les connecte à la note. */
async function connectTags(names: string[]) {
  const clean = Array.from(
    new Set(names.map((t) => t.trim()).filter((t) => t.length > 0))
  );
  const ids: { id: string }[] = [];
  for (const name of clean) {
    const tag = await prisma.tag.upsert({
      where: { name },
      create: { name },
      update: {},
    });
    ids.push({ id: tag.id });
  }
  return ids;
}

export interface NotePayload {
  title: string;
  type: string;
  content: string;
  companyId?: string | null;
  themeId?: string | null;
  tags?: string[];
}

export async function createNote(payload: NotePayload): Promise<ActionResult<{ id: string }>> {
  const parsed = noteSchema.safeParse({
    title: payload.title,
    type: payload.type,
    content: payload.content ?? "",
    companyId: payload.companyId ?? undefined,
    themeId: payload.themeId ?? undefined,
    tags: payload.tags ?? [],
  });
  if (!parsed.success) {
    return fail("Vérifie les champs de la note.", zodFieldErrors(parsed.error));
  }
  try {
    const tagIds = await connectTags(parsed.data.tags);
    const note = await prisma.note.create({
      data: {
        title: parsed.data.title,
        type: parsed.data.type,
        content: parsed.data.content,
        companyId: parsed.data.companyId ?? null,
        themeId: parsed.data.themeId ?? null,
        tags: { connect: tagIds },
      },
    });
    revalidatePath("/notes");
    revalidatePath("/");
    return ok({ id: note.id });
  } catch {
    return fail("Impossible de créer la note.");
  }
}

export async function updateNote(
  id: string,
  payload: NotePayload
): Promise<ActionResult<{ updatedAt: string }>> {
  const parsed = noteSchema.safeParse({
    title: payload.title,
    type: payload.type,
    content: payload.content ?? "",
    companyId: payload.companyId ?? undefined,
    themeId: payload.themeId ?? undefined,
    tags: payload.tags ?? [],
  });
  if (!parsed.success) {
    return fail("Vérifie les champs de la note.", zodFieldErrors(parsed.error));
  }
  try {
    const tagIds = await connectTags(parsed.data.tags);
    const note = await prisma.note.update({
      where: { id },
      data: {
        title: parsed.data.title,
        type: parsed.data.type,
        content: parsed.data.content,
        companyId: parsed.data.companyId ?? null,
        themeId: parsed.data.themeId ?? null,
        tags: { set: tagIds },
      },
    });
    revalidatePath("/notes");
    revalidatePath(`/notes/${id}`);
    revalidatePath("/");
    return ok({ updatedAt: note.updatedAt.toISOString() });
  } catch {
    return fail("Impossible d'enregistrer la note.");
  }
}

/** Création rapide (bouton « Nouvelle note ») puis redirection vers l'éditeur. */
export async function quickCreateNote(opts?: {
  companyId?: string;
  themeId?: string;
}): Promise<void> {
  const note = await prisma.note.create({
    data: {
      title: "Nouvelle note",
      type: "LIBRE",
      content: "",
      companyId: opts?.companyId ?? null,
      themeId: opts?.themeId ?? null,
    },
  });
  revalidatePath("/notes");
  redirect(`/notes/${note.id}`);
}

export async function deleteNote(id: string, redirectTo?: string): Promise<ActionResult<null>> {
  try {
    await prisma.note.delete({ where: { id } });
    revalidatePath("/notes");
    revalidatePath("/");
  } catch {
    return fail("Impossible de supprimer la note.");
  }
  if (redirectTo) redirect(redirectTo);
  return ok(null);
}
