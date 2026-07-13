import path from "node:path";
import { Download, Database, HardDriveDownload } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/PageHeader";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";

export const dynamic = "force-dynamic";

function resolveDbPath(): string {
  const url = process.env.DATABASE_URL ?? "file:./dev.db";
  const filePart = url.replace(/^file:/, "");
  // Les chemins relatifs de Prisma sont résolus depuis le dossier prisma/.
  if (path.isAbsolute(filePart)) return filePart;
  return path.join(process.cwd(), "prisma", filePart);
}

export default async function SettingsPage() {
  const dbPath = resolveDbPath();

  const [companies, themes, notes, sources, risks, relations, nodes] = await Promise.all([
    prisma.company.count(),
    prisma.theme.count(),
    prisma.note.count(),
    prisma.source.count(),
    prisma.risk.count(),
    prisma.relation.count(),
    prisma.graphNode.count(),
  ]);

  const stats = [
    { label: "Entreprises", value: companies },
    { label: "Thèmes", value: themes },
    { label: "Notes", value: notes },
    { label: "Sources", value: sources },
    { label: "Risques", value: risks },
    { label: "Nœuds", value: nodes },
    { label: "Relations", value: relations },
  ];

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-6">
      <PageHeader
        title="Paramètres"
        subtitle="Export, sauvegarde et informations sur ta base de données locale."
      />

      {/* Export JSON */}
      <Card>
        <CardHeader className="flex items-center gap-2">
          <Download size={16} className="text-text-muted" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-text">Exporter les données</h2>
        </CardHeader>
        <CardBody className="space-y-3">
          <p className="text-sm text-text-muted">
            Télécharge l&apos;intégralité de tes données (entreprises, thèmes, notes, sources,
            risques, graphe) dans un fichier JSON unique.
          </p>
          <a
            href="/api/export"
            className="inline-flex h-9 items-center gap-2 rounded-md border border-accent/60 bg-accent/90 px-3.5 text-sm font-medium text-white transition-colors hover:bg-accent"
          >
            <Download size={15} /> Télécharger l&apos;export JSON
          </a>
        </CardBody>
      </Card>

      {/* Base de données */}
      <Card>
        <CardHeader className="flex items-center gap-2">
          <Database size={16} className="text-text-muted" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-text">Base de données SQLite</h2>
        </CardHeader>
        <CardBody className="space-y-4">
          <div>
            <p className="mb-1 text-xs uppercase tracking-wide text-text-faint">
              Emplacement du fichier
            </p>
            <code className="block overflow-x-auto rounded-md border border-border bg-surface-2 px-3 py-2 text-xs text-text">
              {dbPath}
            </code>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {stats.map((s) => (
              <div key={s.label} className="rounded-md border border-border bg-surface-2 px-3 py-2">
                <div className="text-lg font-semibold text-text">{s.value}</div>
                <div className="text-xs text-text-faint">{s.label}</div>
              </div>
            ))}
          </div>
        </CardBody>
      </Card>

      {/* Sauvegarde */}
      <Card>
        <CardHeader className="flex items-center gap-2">
          <HardDriveDownload size={16} className="text-text-muted" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-text">Sauvegarde manuelle</h2>
        </CardHeader>
        <CardBody className="space-y-3 text-sm text-text-muted">
          <p>
            La base est un simple fichier local. Pour en faire une copie datée, lance depuis le
            dossier du projet :
          </p>
          <code className="block rounded-md border border-border bg-surface-2 px-3 py-2 text-xs text-text">
            npm run db:backup
          </code>
          <p className="text-xs text-text-faint">
            La copie est écrite dans le dossier <code>backups/</code> à la racine du projet. Tu peux
            aussi copier manuellement le fichier ci-dessus lorsque l&apos;application est arrêtée.
          </p>
        </CardBody>
      </Card>
    </div>
  );
}
