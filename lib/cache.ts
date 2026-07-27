import { unstable_cache, revalidateTag } from "next/cache";
import { getCurrentUserId } from "./auth";

// ---------------------------------------------------------------------------
// Cache de données taggé
// ---------------------------------------------------------------------------
// La base est hébergée sur Neon : chaque requête Prisma paie un aller-retour
// réseau. Toutes les lectures passent donc par `cachedQuery`, qui mémorise le
// résultat côté serveur (Data Cache de Next). Les server actions invalident
// les tags concernés après chaque écriture via `invalidate(...)` — le
// `revalidate` ci-dessous n'est qu'un filet de sécurité.
// ---------------------------------------------------------------------------

export const TAG = {
  companies: "companies",
  themes: "themes",
  notes: "notes",
  folders: "folders",
  tags: "tags",
  sources: "sources",
  risks: "risks",
  graph: "graph",
  portfolio: "portfolio",
  watchlist: "watchlist",
  decisions: "decisions",
  storage: "storage",
} as const;

export type CacheTag = (typeof TAG)[keyof typeof TAG];

const ALL_TAGS = Object.values(TAG);
const DEFAULT_REVALIDATE_SECONDS = 900;

const ISO_DATE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;
const DATE_KEY = /(?:At|Date)$/;

// Le Data Cache sérialise en JSON : sur un hit, les champs Date (createdAt,
// updatedAt, publishedAt, buyDate…) reviennent en chaînes ISO. On les ravive
// pour que les composants reçoivent toujours de vrais objets Date.
function reviveDates(value: unknown): void {
  if (Array.isArray(value)) {
    for (const item of value) reviveDates(item);
    return;
  }
  if (value && typeof value === "object" && !(value instanceof Date)) {
    const record = value as Record<string, unknown>;
    for (const key of Object.keys(record)) {
      const field = record[key];
      if (typeof field === "string" && DATE_KEY.test(key) && ISO_DATE.test(field)) {
        record[key] = new Date(field);
      } else if (field && typeof field === "object") {
        reviveDates(field);
      }
    }
  }
}

/**
 * Enveloppe une lecture par un cache taggé. La fonction reçoit `userId` en
 * premier argument (il fait partie de la clé de cache) ; les arguments
 * suivants sont ceux de la fonction exportée.
 */
export function cachedQuery<A extends unknown[], R>(
  name: string,
  tags: CacheTag[],
  fn: (userId: string, ...args: A) => Promise<R>
): (...args: A) => Promise<R> {
  const cached = unstable_cache(fn, ["gootm", name], {
    tags: [...tags],
    revalidate: DEFAULT_REVALIDATE_SECONDS,
  });
  return async (...args: A) => {
    const result = await cached(await getCurrentUserId(), ...args);
    reviveDates(result);
    return result;
  };
}

/** Invalide un ou plusieurs domaines après une écriture. */
export function invalidate(...tags: CacheTag[]) {
  for (const tag of new Set(tags)) revalidateTag(tag);
}

/** Invalide tout le cache de données (écritures transverses : import, reset…). */
export function invalidateAll() {
  for (const tag of ALL_TAGS) revalidateTag(tag);
}
