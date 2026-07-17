"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { ok, fail, type ActionResult } from "@/lib/action-result";
import { getCurrentUserId } from "@/lib/auth";
import { invalidate, TAG } from "@/lib/cache";

const folderNameSchema = z.string().trim().min(1, "Le nom est requis").max(60, "Nom trop long");
const emojiSchema = z.string().trim().max(8).optional();

function invalidateFolders() {
  invalidate(TAG.folders, TAG.notes);
  revalidatePath("/notes");
}

async function ownedFolder(userId: string, id: string) {
  return prisma.noteFolder.findFirst({ where: { id, userId } });
}

export async function createNoteFolder(input: {
  name: string;
  emoji?: string;
  parentId?: string | null;
}): Promise<ActionResult<{ id: string }>> {
  const name = folderNameSchema.safeParse(input.name);
  const emoji = emojiSchema.safeParse(input.emoji);
  if (!name.success) return fail(name.error.issues[0]?.message ?? "Nom invalide.");
  if (!emoji.success) return fail("Émoji invalide.");
  try {
    const userId = await getCurrentUserId();
    if (input.parentId && !(await ownedFolder(userId, input.parentId))) {
      return fail("Dossier parent introuvable.");
    }
    const last = await prisma.noteFolder.aggregate({
      where: { userId, parentId: input.parentId ?? null },
      _max: { position: true },
    });
    const folder = await prisma.noteFolder.create({
      data: {
        name: name.data,
        emoji: emoji.data || null,
        parentId: input.parentId ?? null,
        position: (last._max.position ?? 0) + 1,
        userId,
      },
    });
    invalidateFolders();
    return ok({ id: folder.id });
  } catch {
    return fail("Impossible de créer le dossier.");
  }
}

export async function renameNoteFolder(
  id: string,
  input: { name: string; emoji?: string | null }
): Promise<ActionResult<null>> {
  const name = folderNameSchema.safeParse(input.name);
  if (!name.success) return fail(name.error.issues[0]?.message ?? "Nom invalide.");
  try {
    const userId = await getCurrentUserId();
    const updated = await prisma.noteFolder.updateMany({
      where: { id, userId },
      data: { name: name.data, emoji: input.emoji?.trim() || null },
    });
    if (updated.count === 0) return fail("Dossier introuvable.");
    invalidateFolders();
    return ok(null);
  } catch {
    return fail("Impossible de renommer le dossier.");
  }
}

/** Déplace un dossier sous un autre parent (ou à la racine), en refusant les cycles. */
export async function moveNoteFolder(
  id: string,
  parentId: string | null
): Promise<ActionResult<null>> {
  try {
    const userId = await getCurrentUserId();
    const folder = await ownedFolder(userId, id);
    if (!folder) return fail("Dossier introuvable.");
    if (parentId) {
      if (parentId === id) return fail("Un dossier ne peut pas se contenir lui-même.");
      let cursor = await ownedFolder(userId, parentId);
      if (!cursor) return fail("Dossier cible introuvable.");
      while (cursor?.parentId) {
        if (cursor.parentId === id) {
          return fail("Impossible de déplacer un dossier dans un de ses sous-dossiers.");
        }
        cursor = await prisma.noteFolder.findUnique({ where: { id: cursor.parentId } });
      }
    }
    const last = await prisma.noteFolder.aggregate({
      where: { userId, parentId: parentId ?? null },
      _max: { position: true },
    });
    await prisma.noteFolder.update({
      where: { id },
      data: { parentId: parentId ?? null, position: (last._max.position ?? 0) + 1 },
    });
    invalidateFolders();
    return ok(null);
  } catch {
    return fail("Impossible de déplacer le dossier.");
  }
}

/**
 * Supprime un dossier et ses sous-dossiers. Les notes qu'ils contenaient ne
 * sont pas supprimées : elles reviennent à la racine.
 */
export async function deleteNoteFolder(id: string): Promise<ActionResult<null>> {
  try {
    const userId = await getCurrentUserId();
    const deleted = await prisma.noteFolder.deleteMany({ where: { id, userId } });
    if (deleted.count === 0) return fail("Dossier introuvable.");
    invalidateFolders();
    return ok(null);
  } catch {
    return fail("Impossible de supprimer le dossier.");
  }
}

/** Range une note dans un dossier (ou la sort de tout dossier avec `null`). */
export async function moveNoteToFolder(
  noteId: string,
  folderId: string | null
): Promise<ActionResult<null>> {
  try {
    const userId = await getCurrentUserId();
    if (folderId && !(await ownedFolder(userId, folderId))) {
      return fail("Dossier introuvable.");
    }
    const updated = await prisma.note.updateMany({
      where: { id: noteId, userId },
      data: { folderId },
    });
    if (updated.count === 0) return fail("Note introuvable.");
    invalidateFolders();
    revalidatePath(`/notes/${noteId}`);
    return ok(null);
  } catch {
    return fail("Impossible de déplacer la note.");
  }
}
