"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { noteSchema } from "@/lib/validations";
import { ok, fail, zodFieldErrors, type ActionResult } from "@/lib/action-result";
import { getCurrentUserId } from "@/lib/auth";
import { invalidate, TAG } from "@/lib/cache";
import { deleteObject } from "@/lib/storage";
import { getVisibleCompany, isThemeOwnedByUser } from "@/lib/ownership";
import { getNoteTemplate, type NoteTemplateId } from "@/lib/note-templates";

/** Normalise une liste de noms de tags et les connecte à la note (par utilisateur). */
async function connectTags(userId: string, names: string[]) {
  const clean = Array.from(new Set(names.map((t) => t.trim()).filter((t) => t.length > 0)));
  const ids: { id: string }[] = [];
  for (const name of clean) {
    const tag = await prisma.tag.upsert({
      where: { userId_name: { userId, name } },
      create: { name, userId },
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
  folderId?: string | null;
  tags?: string[];
}

function invalidateNotes() {
  invalidate(TAG.notes, TAG.tags, TAG.folders);
}

async function noteTargetError(
  userId: string,
  data: { companyId?: string | null; themeId?: string | null; folderId?: string | null }
): Promise<string | null> {
  const [company, themeOwned, folder] = await Promise.all([
    data.companyId ? getVisibleCompany(userId, data.companyId) : null,
    data.themeId ? isThemeOwnedByUser(userId, data.themeId) : true,
    data.folderId
      ? prisma.noteFolder.findFirst({ where: { id: data.folderId, userId }, select: { id: true } })
      : null,
  ]);
  if (data.companyId && !company) return "Entreprise introuvable.";
  if (!themeOwned) return "Thème introuvable.";
  if (data.folderId && !folder) return "Dossier introuvable.";
  return null;
}

export async function createNote(payload: NotePayload): Promise<ActionResult<{ id: string }>> {
  const parsed = noteSchema.safeParse({
    title: payload.title,
    type: payload.type,
    content: payload.content ?? "",
    companyId: payload.companyId ?? undefined,
    themeId: payload.themeId ?? undefined,
    folderId: payload.folderId ?? undefined,
    tags: payload.tags ?? [],
  });
  if (!parsed.success) {
    return fail("Vérifie les champs de la note.", zodFieldErrors(parsed.error));
  }
  try {
    const userId = await getCurrentUserId();
    const targetError = await noteTargetError(userId, parsed.data);
    if (targetError) return fail(targetError);
    const tagIds = await connectTags(userId, parsed.data.tags);
    const note = await prisma.note.create({
      data: {
        title: parsed.data.title,
        type: parsed.data.type,
        content: parsed.data.content,
        companyId: parsed.data.companyId ?? null,
        themeId: parsed.data.themeId ?? null,
        folderId: parsed.data.folderId ?? null,
        tags: { connect: tagIds },
        userId,
      },
    });
    invalidateNotes();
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
    folderId: payload.folderId ?? undefined,
    tags: payload.tags ?? [],
  });
  if (!parsed.success) {
    return fail("Vérifie les champs de la note.", zodFieldErrors(parsed.error));
  }
  try {
    const userId = await getCurrentUserId();
    const owned = await prisma.note.findFirst({ where: { id, userId }, select: { id: true } });
    if (!owned) return fail("Note introuvable.");
    const targetError = await noteTargetError(userId, parsed.data);
    if (targetError) return fail(targetError);
    const tagIds = await connectTags(userId, parsed.data.tags);
    const note = await prisma.note.update({
      where: { id },
      data: {
        title: parsed.data.title,
        type: parsed.data.type,
        content: parsed.data.content,
        companyId: parsed.data.companyId ?? null,
        themeId: parsed.data.themeId ?? null,
        folderId: parsed.data.folderId ?? null,
        tags: { set: tagIds },
      },
    });
    invalidateNotes();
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
  folderId?: string;
  templateId?: NoteTemplateId;
}): Promise<void> {
  const userId = await getCurrentUserId();
  const targetError = await noteTargetError(userId, opts ?? {});
  if (targetError) throw new Error(targetError);
  const template = getNoteTemplate(opts?.templateId);
  const note = await prisma.note.create({
    data: {
      title: template.id === "blank" ? "Nouvelle note" : template.title,
      type: template.type,
      content: template.content,
      companyId: opts?.companyId ?? null,
      themeId: opts?.themeId ?? null,
      folderId: opts?.folderId ?? null,
      userId,
    },
  });
  invalidateNotes();
  revalidatePath("/notes");
  redirect(`/notes/${note.id}`);
}

export async function deleteNote(id: string, redirectTo?: string): Promise<ActionResult<null>> {
  try {
    const userId = await getCurrentUserId();
    // Les images téléversées depuis cette note sont libérées avec elle.
    const attachments = await prisma.attachment.findMany({
      where: { noteId: id, userId },
      select: { id: true, key: true },
    });
    const deleted = await prisma.note.deleteMany({ where: { id, userId } });
    if (deleted.count === 0) return fail("Note introuvable.");
    if (attachments.length) {
      await prisma.attachment.deleteMany({ where: { id: { in: attachments.map((a) => a.id) } } });
      await Promise.allSettled(attachments.map((a) => deleteObject(a.key)));
      invalidate(TAG.storage);
    }
    invalidateNotes();
    revalidatePath("/notes");
    revalidatePath("/");
  } catch {
    return fail("Impossible de supprimer la note.");
  }
  if (redirectTo) redirect(redirectTo);
  return ok(null);
}
