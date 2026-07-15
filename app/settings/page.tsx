import { Download, Database, HardDriveDownload } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/PageHeader";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";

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

  const [companies, themes, notes, sources, risks, relations, nodes, graphs] = await Promise.all([
    prisma.company.count(),
    prisma.theme.count(),
    prisma.note.count(),
    prisma.source.count(),
    prisma.risk.count(),
    prisma.relation.count(),
    prisma.graphNode.count(),
    prisma.researchGraph.count(),
  ]);

  const stats = [
    { label: "Entreprises", value: companies },
    { label: "Thèmes", value: themes },
    { label: "Notes", value: notes },
    { label: "Sources", value: sources },
    { label: "Risques", value: risks },
    { label: "Nœuds", value: nodes },
    { label: "Relations", value: relations },
    { label: "Graphes", value: graphs },
  ];

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-6">
      <PageHeader
        title="Paramètres"
        subtitle="Export, sauvegarde et informations sur ta base de données."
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
          <h2 className="text-sm font-semibold text-text">Base de données Postgres (Neon)</h2>
        </CardHeader>
        <CardBody className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <p className="mb-1 text-xs uppercase tracking-wide text-text-faint">Hôte</p>
              <code className="block overflow-x-auto rounded-md border border-border bg-surface-2 px-3 py-2 text-xs text-text">
                {db.host}
              </code>
            </div>
            <div>
              <p className="mb-1 text-xs uppercase tracking-wide text-text-faint">Base</p>
              <code className="block overflow-x-auto rounded-md border border-border bg-surface-2 px-3 py-2 text-xs text-text">
                {db.name}
              </code>
            </div>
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
          <h2 className="text-sm font-semibold text-text">Sauvegarde</h2>
        </CardHeader>
        <CardBody className="space-y-3 text-sm text-text-muted">
          <p>
            La base est hébergée sur <strong>Neon</strong>, qui assure des sauvegardes automatiques
            et la restauration à un instant donné (<em>point-in-time restore</em>) depuis son
            tableau de bord.
          </p>
          <p className="text-xs text-text-faint">
            Pour une copie locale complète, utilise le bouton{" "}
            <em>« Télécharger l&apos;export JSON »</em> ci-dessus, ou <code>pg_dump</code> avec la
            chaîne de connexion du projet.
          </p>
        </CardBody>
      </Card>
    </div>
  );
}
