import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/auth";
import { getStorageUsage } from "@/lib/queries";
import { isS3Configured, STORAGE_QUOTA_BYTES } from "@/lib/storage";
import { SettingsContent } from "@/components/settings/SettingsContent";
import type { TranslationKey } from "@/components/i18n/LanguageProvider";

export const dynamic = "force-dynamic";

/** Infos non sensibles sur la base (hôte + nom), sans jamais exposer les identifiants. */
function describeDatabase(): { host: string; name: string } {
  const url = process.env.DATABASE_URL ?? "";
  try {
    const u = new URL(url);
    return { host: u.host || "—", name: u.pathname.replace(/^\//, "") || "—" };
  } catch {
    return { host: "—", name: "—" };
  }
}

export default async function SettingsPage() {
  const db = describeDatabase();
  const userId = await getCurrentUserId();

  const [companies, themes, notes, sources, risks, relations, nodes, graphs, storage] =
    await Promise.all([
      prisma.userCompany.count({ where: { userId } }),
      prisma.theme.count({ where: { userId } }),
      prisma.note.count({ where: { userId } }),
      prisma.source.count({ where: { userId } }),
      prisma.risk.count({ where: { userId } }),
      prisma.relation.count({ where: { userId } }),
      prisma.graphNode.count({ where: { userId } }),
      prisma.researchGraph.count({ where: { userId } }),
      getStorageUsage(),
    ]);

  const stats: Array<{ key: TranslationKey; value: number }> = [
    { key: "companies", value: companies },
    { key: "themes", value: themes },
    { key: "notes", value: notes },
    { key: "sources", value: sources },
    { key: "risks", value: risks },
    { key: "nodes", value: nodes },
    { key: "relations", value: relations },
    { key: "graphs", value: graphs },
  ];

  return (
    <SettingsContent
      database={db}
      stats={stats}
      storage={{
        usedBytes: storage.usedBytes,
        quotaBytes: STORAGE_QUOTA_BYTES,
        fileCount: storage.fileCount,
        s3Configured: isS3Configured(),
      }}
    />
  );
}
