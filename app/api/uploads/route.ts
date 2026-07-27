import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/auth";
import { invalidate, TAG } from "@/lib/cache";
import { getVisibleCompany, isThemeOwnedByUser } from "@/lib/ownership";
import {
  ALLOWED_IMAGE_TYPES,
  MAX_FILE_BYTES,
  STORAGE_QUOTA_BYTES,
  publicUrl,
  putObject,
} from "@/lib/storage";

export const dynamic = "force-dynamic";

/** Téléverse une image de recherche et la comptabilise dans le quota utilisateur. */
export async function POST(request: Request) {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }

  const file = form.get("file");
  const noteId = form.get("noteId");
  const companyId = form.get("companyId");
  const themeId = form.get("themeId");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Aucun fichier reçu." }, { status: 400 });
  }

  const extension = ALLOWED_IMAGE_TYPES[file.type];
  if (!extension) {
    return NextResponse.json(
      { error: "Format non pris en charge (JPEG, PNG, GIF, WebP ou AVIF)." },
      { status: 415 }
    );
  }
  if (file.size > MAX_FILE_BYTES) {
    return NextResponse.json(
      { error: `Image trop lourde (max ${Math.round(MAX_FILE_BYTES / 1024 / 1024)} Mo).` },
      { status: 413 }
    );
  }

  const userId = await getCurrentUserId();
  const targetIds = [noteId, companyId, themeId].filter(
    (value): value is string => typeof value === "string" && value.length > 0
  );
  if (targetIds.length > 1) {
    return NextResponse.json(
      { error: "Une image ne peut être rattachée qu'à un seul élément." },
      { status: 400 }
    );
  }

  const { _sum } = await prisma.attachment.aggregate({
    where: { userId },
    _sum: { size: true },
  });
  const used = _sum.size ?? 0;
  if (used + file.size > STORAGE_QUOTA_BYTES) {
    const quotaMb = Math.round(STORAGE_QUOTA_BYTES / 1024 / 1024);
    return NextResponse.json(
      {
        error: `Quota de stockage atteint (${quotaMb} Mo). Supprime des images pour libérer de l'espace.`,
      },
      { status: 413 }
    );
  }

  if (typeof noteId === "string" && noteId) {
    const note = await prisma.note.findFirst({
      where: { id: noteId, userId },
      select: { id: true },
    });
    if (!note) return NextResponse.json({ error: "Note introuvable." }, { status: 404 });
  }
  if (typeof companyId === "string" && companyId) {
    const company = await getVisibleCompany(userId, companyId);
    if (!company) return NextResponse.json({ error: "Entreprise introuvable." }, { status: 404 });
  }
  if (typeof themeId === "string" && themeId) {
    const owned = await isThemeOwnedByUser(userId, themeId);
    if (!owned) return NextResponse.json({ error: "Thème introuvable." }, { status: 404 });
  }

  const key = `${userId}/${randomUUID()}.${extension}`;
  try {
    await putObject(key, Buffer.from(await file.arrayBuffer()), file.type);
  } catch {
    return NextResponse.json({ error: "Impossible d'enregistrer le fichier." }, { status: 500 });
  }

  const attachment = await prisma.attachment.create({
    data: {
      key,
      filename: file.name || `image.${extension}`,
      mimeType: file.type,
      size: file.size,
      noteId: typeof noteId === "string" && noteId ? noteId : null,
      companyId: typeof companyId === "string" && companyId ? companyId : null,
      themeId: typeof themeId === "string" && themeId ? themeId : null,
      userId,
    },
  });
  invalidate(TAG.storage);

  return NextResponse.json({ id: attachment.id, url: publicUrl(key), size: file.size });
}
