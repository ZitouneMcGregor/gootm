import { z } from "zod";
import { prisma } from "./prisma";

export const graphPublicationSnapshotSchema = z.object({
  schemaVersion: z.literal(1),
  generatedAt: z.string().datetime(),
  nodes: z.array(
    z.object({
      id: z.string(),
      label: z.string(),
      type: z.string(),
      description: z.string().nullable(),
      positionX: z.number().finite(),
      positionY: z.number().finite(),
      width: z.number().finite().nullable(),
      height: z.number().finite().nullable(),
    })
  ),
  relations: z.array(
    z.object({
      id: z.string(),
      type: z.string(),
      strength: z.string(),
      description: z.string().nullable(),
      sourceNodeId: z.string(),
      targetNodeId: z.string(),
    })
  ),
});

export type GraphPublicationSnapshot = z.infer<typeof graphPublicationSnapshotSchema>;

export interface PublicGraphPublication {
  title: string;
  authorName: string | null;
  version: number;
  publishedAt: string;
  updatedAt: string;
  snapshot: GraphPublicationSnapshot;
}

const PUBLIC_TOKEN = /^[A-Za-z0-9_-]{20,80}$/;

/** Lecture publique : le token actif est l'unique porte d'entrée. */
export async function getActiveGraphPublication(
  token: string
): Promise<PublicGraphPublication | null> {
  const normalized = token.trim();
  if (!PUBLIC_TOKEN.test(normalized)) return null;

  const publication = await prisma.graphPublication.findFirst({
    where: { token: normalized, isActive: true },
    select: {
      title: true,
      snapshot: true,
      version: true,
      publishedAt: true,
      updatedAt: true,
      owner: { select: { name: true } },
    },
  });
  if (!publication) return null;

  const snapshot = graphPublicationSnapshotSchema.safeParse(publication.snapshot);
  if (!snapshot.success) return null;

  return {
    title: publication.title,
    authorName: publication.owner.name,
    version: publication.version,
    publishedAt: publication.publishedAt.toISOString(),
    updatedAt: publication.updatedAt.toISOString(),
    snapshot: snapshot.data,
  };
}
