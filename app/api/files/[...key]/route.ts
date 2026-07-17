import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/auth";
import { isS3Configured, readLocalObject } from "@/lib/storage";

export const dynamic = "force-dynamic";

/**
 * Sert les fichiers du driver de stockage local (dev sans S3). En production
 * avec S3/R2 configuré, les URLs publiques pointent directement vers le bucket
 * et cette route ne sert plus rien.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ key: string[] }> }
) {
  if (isS3Configured()) return new NextResponse(null, { status: 404 });

  const { key: parts } = await params;
  const key = parts.join("/");

  const userId = await getCurrentUserId();
  const attachment = await prisma.attachment.findFirst({
    where: { key, userId },
    select: { mimeType: true },
  });
  if (!attachment) return new NextResponse(null, { status: 404 });

  const body = await readLocalObject(key);
  if (!body) return new NextResponse(null, { status: 404 });

  return new NextResponse(new Uint8Array(body), {
    headers: {
      "Content-Type": attachment.mimeType,
      "Cache-Control": "private, max-age=31536000, immutable",
    },
  });
}
