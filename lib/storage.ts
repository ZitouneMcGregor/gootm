import { promises as fs } from "fs";
import path from "path";
import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
} from "@aws-sdk/client-s3";

// ---------------------------------------------------------------------------
// Stockage de fichiers (images des notes)
// ---------------------------------------------------------------------------
// Deux drivers, choisis automatiquement selon les variables d'environnement :
//
// - S3 compatible (recommandé : Cloudflare R2, mais AWS S3 / MinIO marchent
//   aussi). Requis : S3_ENDPOINT, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY,
//   S3_BUCKET et S3_PUBLIC_URL (domaine public du bucket, sans slash final).
// - Disque local (.uploads/ à la racine, servi par /api/files/…) : repli de
//   développement quand S3 n'est pas configuré. Ne survit pas à un déploiement
//   serverless — configurer S3 en production.
//
// Le quota par utilisateur est STORAGE_QUOTA_MB (défaut : 200 Mo).
// ---------------------------------------------------------------------------

const LOCAL_DIR = path.join(process.cwd(), ".uploads");

export const STORAGE_QUOTA_BYTES =
  Math.max(1, Number(process.env.STORAGE_QUOTA_MB) || 200) * 1024 * 1024;

/** Taille maximale d'un fichier téléversé (8 Mo). */
export const MAX_FILE_BYTES = 8 * 1024 * 1024;

/** Types d'images acceptés (pas de SVG : risque de script embarqué). */
export const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/gif": "gif",
  "image/webp": "webp",
  "image/avif": "avif",
};

function s3Config() {
  const { S3_ENDPOINT, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY, S3_BUCKET, S3_PUBLIC_URL } =
    process.env;
  if (!S3_ENDPOINT || !S3_ACCESS_KEY_ID || !S3_SECRET_ACCESS_KEY || !S3_BUCKET || !S3_PUBLIC_URL) {
    return null;
  }
  return {
    endpoint: S3_ENDPOINT,
    accessKeyId: S3_ACCESS_KEY_ID,
    secretAccessKey: S3_SECRET_ACCESS_KEY,
    bucket: S3_BUCKET,
    publicUrl: S3_PUBLIC_URL.replace(/\/$/, ""),
  };
}

let s3Client: S3Client | null = null;
function getS3(config: NonNullable<ReturnType<typeof s3Config>>): S3Client {
  s3Client ??= new S3Client({
    region: process.env.S3_REGION || "auto",
    endpoint: config.endpoint,
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    },
  });
  return s3Client;
}

export function isS3Configured(): boolean {
  return s3Config() !== null;
}

/** Refuse tout composant de chemin suspect ("..", slash, antislash…). */
function assertSafeKey(key: string) {
  if (!/^[a-zA-Z0-9_-]+\/[a-zA-Z0-9._-]+$/.test(key) || key.includes("..")) {
    throw new Error(`Clé de stockage invalide : ${key}`);
  }
}

export async function putObject(key: string, body: Buffer, contentType: string): Promise<void> {
  assertSafeKey(key);
  const config = s3Config();
  if (config) {
    await getS3(config).send(
      new PutObjectCommand({
        Bucket: config.bucket,
        Key: key,
        Body: body,
        ContentType: contentType,
        CacheControl: "public, max-age=31536000, immutable",
      })
    );
    return;
  }
  const filePath = path.join(LOCAL_DIR, key);
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, body);
}

export async function deleteObject(key: string): Promise<void> {
  assertSafeKey(key);
  const config = s3Config();
  if (config) {
    await getS3(config).send(new DeleteObjectCommand({ Bucket: config.bucket, Key: key }));
    return;
  }
  await fs.rm(path.join(LOCAL_DIR, key), { force: true });
}

export async function readLocalObject(key: string): Promise<Buffer | null> {
  assertSafeKey(key);
  try {
    return await fs.readFile(path.join(LOCAL_DIR, key));
  } catch {
    return null;
  }
}

/** Lit un objet quel que soit le driver, notamment pour la sauvegarde complète. */
export async function readObject(key: string): Promise<Buffer | null> {
  assertSafeKey(key);
  const config = s3Config();
  if (!config) return readLocalObject(key);

  try {
    const response = await getS3(config).send(
      new GetObjectCommand({
        Bucket: config.bucket,
        Key: key,
      })
    );
    if (!response.Body) return null;
    return Buffer.from(await response.Body.transformToByteArray());
  } catch {
    return null;
  }
}

/** URL publique servie aux clients (et stockée dans le Markdown des notes). */
export function publicUrl(key: string): string {
  const config = s3Config();
  return config ? `${config.publicUrl}/${key}` : `/api/files/${key}`;
}
