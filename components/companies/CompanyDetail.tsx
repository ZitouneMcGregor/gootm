"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Pencil, Share2, Plus, Trash2, Globe } from "lucide-react";
import type {
  Company,
  Note,
  Source,
  Risk,
  PortfolioPosition,
  WatchlistItem,
} from "@prisma/client";
import { updateCompanyField, deleteCompany } from "@/app/actions/company";
import type { RelationView } from "@/lib/queries";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Tabs } from "@/components/ui/Tabs";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { CompanyStatusBadge, ConvictionBadge } from "@/components/shared/Badges";
import { MarkdownSection } from "@/components/shared/MarkdownSection";
import { RelationsList } from "@/components/shared/RelationsList";
import { SourcesList } from "@/components/sources/SourcesList";
import { RisksList } from "./RisksList";
import { NotesMiniList } from "@/components/notes/NotesMiniList";
import { NewNoteButton } from "@/components/notes/NewNoteButton";
import { CompanyForm } from "./CompanyForm";
import { RelationForm, type NodeOption } from "@/components/graph/RelationForm";
import { CompanyMarketPanel } from "./CompanyMarketPanel";
import { useToast } from "@/components/ui/Toast";
import { cn } from "@/lib/utils";

type FullCompany = Company & {
  notes: Note[];
  sources: Source[];
  risks: Risk[];
  positions: PortfolioPosition[];
  watchlistItems: WatchlistItem[];
};

const THESIS_TEMPLATE = `# Thèse d'investissement

## Pourquoi cette entreprise est intéressante

## Pourquoi maintenant

## Ce que le marché pourrait sous-estimer

## Avantages concurrentiels

## Catalyseurs

## Éléments qui invalideraient la thèse
`;

const TABS = [
  { value: "synthese", label: "Synthèse" },
  { value: "these", label: "Thèse" },
  { value: "risques", label: "Risques" },
  { value: "relations", label: "Relations" },
  { value: "sources", label: "Sources" },
  { value: "notes", label: "Notes" },
];

export function CompanyDetail({
  company,
  relations,
  nodes,
  companyNodeId,
}: {
  company: FullCompany;
  relations: RelationView[];
  nodes: NodeOption[];
  companyNodeId?: string;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [tab, setTab] = React.useState("synthese");
  const [editOpen, setEditOpen] = React.useState(false);
  const [relOpen, setRelOpen] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);

  return (
    <div className="mx-auto max-w-5xl space-y-5 p-6">
      {/* En-tête */}
      <div className="space-y-3">
        <Link href="/companies" className="text-xs text-text-faint hover:text-text">
          ← Entreprises
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-semibold tracking-tight text-text">{company.name}</h1>
              {company.ticker && (
                <span className="rounded border border-border px-1.5 py-0.5 text-xs text-text-muted">
                  {company.ticker}
                </span>
              )}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <CompanyStatusBadge status={company.status} />
              <ConvictionBadge conviction={company.conviction} />
              {company.sector && <span className="text-sm text-text-muted">{company.sector}</span>}
              {company.country && (
                <span className="text-sm text-text-faint">· {company.country}</span>
              )}
              <span
                className={cn(
                  "rounded-full border px-2 py-0.5 text-[11px] font-medium",
                  company.peaEligible === true
                    ? "border-positive/40 bg-positive-soft text-positive"
                    : company.peaEligible === false
                      ? "border-border bg-surface-2 text-text-faint"
                      : "border-border bg-transparent text-text-faint"
                )}
              >
                {company.peaEligible === true
                  ? "PEA"
                  : company.peaEligible === false
                    ? "Non PEA"
                    : "PEA à renseigner"}
              </span>
              {company.website && (
                <a
                  href={company.website}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex items-center gap-1 text-sm text-accent hover:underline"
                >
                  <Globe size={13} /> Site
                </a>
              )}
            </div>
            {company.description && (
              <p className="mt-2 max-w-2xl text-sm text-text-muted">{company.description}</p>
            )}
          </div>
          <div className="flex flex-shrink-0 flex-wrap items-center gap-2">
            <Button size="sm" variant="secondary" onClick={() => setEditOpen(true)}>
              <Pencil size={14} /> Modifier
            </Button>
            <NewNoteButton companyId={company.id} variant="secondary" label="Créer une note" />
            <Button size="sm" variant="secondary" onClick={() => setRelOpen(true)}>
              <Plus size={14} /> Relation
            </Button>
            <Button
              size="sm"
              variant="danger"
              onClick={() => setDeleteOpen(true)}
              aria-label="Supprimer"
            >
              <Trash2 size={14} />
            </Button>
          </div>
        </div>
      </div>

      {/* Cours de Bourse (si un ticker est renseigné) */}
      {company.ticker ? (
        <CompanyMarketPanel
          companyId={company.id}
          companyName={company.name}
          symbol={company.ticker}
          positions={company.positions}
          watchlistItem={company.watchlistItems[0] ?? null}
        />
      ) : (
        <p className="text-xs text-text-faint">
          Renseigne un ticker (bouton « Modifier ») pour afficher le cours et le graphique de la
          valeur.
        </p>
      )}

      <Tabs tabs={TABS} value={tab} onValueChange={setTab} />

      {/* Contenu */}
      {tab === "synthese" && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <MarkdownSection
            title="Description de l'activité"
            value={company.businessOverview}
            entityId={company.id}
            field="businessOverview"
            action={updateCompanyField}
          />
          <MarkdownSection
            title="Produits & services"
            value={company.productsAndServices}
            entityId={company.id}
            field="productsAndServices"
            action={updateCompanyField}
          />
          <MarkdownSection
            title="Clients principaux"
            value={company.mainCustomers}
            entityId={company.id}
            field="mainCustomers"
            action={updateCompanyField}
          />
          <MarkdownSection
            title="Fournisseurs principaux"
            value={company.mainSuppliers}
            entityId={company.id}
            field="mainSuppliers"
            action={updateCompanyField}
          />
          <MarkdownSection
            title="Concurrents"
            value={company.competitors}
            entityId={company.id}
            field="competitors"
            action={updateCompanyField}
          />
          <MarkdownSection
            title="Avantage concurrentiel"
            value={company.competitiveAdvantage}
            entityId={company.id}
            field="competitiveAdvantage"
            action={updateCompanyField}
          />
          <MarkdownSection
            title="Raisons de suivre l'entreprise"
            value={company.reasonsToFollow}
            entityId={company.id}
            field="reasonsToFollow"
            action={updateCompanyField}
          />
          <MarkdownSection
            title="Questions encore ouvertes"
            value={company.openQuestions}
            entityId={company.id}
            field="openQuestions"
            action={updateCompanyField}
          />
        </div>
      )}

      {tab === "these" && (
        <MarkdownSection
          title="Thèse d'investissement"
          value={company.investmentThesis || THESIS_TEMPLATE}
          entityId={company.id}
          field="investmentThesis"
          action={updateCompanyField}
          minRows={18}
        />
      )}

      {tab === "risques" && <RisksList risks={company.risks} companyId={company.id} />}

      {tab === "relations" && (
        <div className="space-y-3">
          <div className="flex justify-end gap-2">
            {companyNodeId && (
              <Link href={`/graph?focus=${companyNodeId}`}>
                <Button size="sm" variant="secondary">
                  <Share2 size={14} /> Voir dans le graphe
                </Button>
              </Link>
            )}
            <Button size="sm" variant="secondary" onClick={() => setRelOpen(true)}>
              <Plus size={14} /> Ajouter une relation
            </Button>
          </div>
          <RelationsList relations={relations} />
        </div>
      )}

      {tab === "sources" && <SourcesList sources={company.sources} companyId={company.id} />}

      {tab === "notes" && (
        <div className="space-y-3">
          <div className="flex justify-end">
            <NewNoteButton companyId={company.id} label="Créer une note" variant="secondary" />
          </div>
          <NotesMiniList notes={company.notes} />
        </div>
      )}

      {/* Dialogs */}
      <Dialog
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Modifier l'entreprise"
        className="max-w-2xl"
      >
        <CompanyForm company={company} onDone={() => setEditOpen(false)} />
      </Dialog>

      <Dialog
        open={relOpen}
        onClose={() => setRelOpen(false)}
        title="Nouvelle relation"
        className="max-w-xl"
      >
        <RelationForm
          nodes={nodes}
          defaultSourceNodeId={companyNodeId}
          onDone={() => setRelOpen(false)}
        />
      </Dialog>

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title={`Supprimer « ${company.name} » ?`}
        description="L'entreprise, son nœud de graphe et ses risques seront supprimés. Les notes et sources seront déliées. Action irréversible."
        onConfirm={async () => {
          const res = await deleteCompany(company.id);
          // deleteCompany redirige en cas de succès ; en cas d'échec on affiche l'erreur.
          if (res && !res.ok) toast(res.error, "error");
          else router.push("/companies");
        }}
      />
    </div>
  );
}
