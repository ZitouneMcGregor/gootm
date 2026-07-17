"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  FileText,
  Globe,
  Handshake,
  Network,
  PackageOpen,
  Pencil,
  Plus,
  Share2,
  ShieldAlert,
  StickyNote,
  Swords,
  Trash2,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { Note, Source, Risk, PortfolioPosition, WatchlistItem } from "@prisma/client";
import type { CompanyView } from "@/lib/company-view";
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

type FullCompany = CompanyView & {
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

type CompanyTab = "synthese" | "these" | "risques" | "relations" | "sources" | "notes" | "marche";

const COMPANY_TABS = new Set<CompanyTab>([
  "synthese",
  "these",
  "risques",
  "relations",
  "sources",
  "notes",
  "marche",
]);

function isCompanyTab(value: string | null): value is CompanyTab {
  return value !== null && COMPANY_TABS.has(value as CompanyTab);
}

type LandscapeGroup = "suppliers" | "customers" | "competitors" | "partners";

function landscapeGroupFor(relation: RelationView): LandscapeGroup | null {
  if (relation.type === "CONCURRENT_DE") return "competitors";
  if (relation.type === "PARTENAIRE_DE") return "partners";
  if (relation.type === "FOURNIT") {
    return relation.direction === "in" ? "suppliers" : "customers";
  }
  if (relation.type === "CLIENT_DE") {
    return relation.direction === "out" ? "suppliers" : "customers";
  }
  return null;
}

function relationHref(relation: RelationView): string | null {
  if (relation.otherCompanyId) return `/companies/${relation.otherCompanyId}`;
  if (relation.otherThemeId) return `/themes/${relation.otherThemeId}`;
  return null;
}

function RelationshipLandscape({
  relations,
  companyNodeId,
  onAddRelation,
  onViewAll,
}: {
  relations: RelationView[];
  companyNodeId?: string;
  onAddRelation: () => void;
  onViewAll: () => void;
}) {
  const grouped: Record<LandscapeGroup, RelationView[]> = {
    suppliers: [],
    customers: [],
    competitors: [],
    partners: [],
  };
  for (const relation of relations) {
    const group = landscapeGroupFor(relation);
    if (group) grouped[group].push(relation);
  }

  const groups: Array<{
    key: LandscapeGroup;
    label: string;
    emptyLabel: string;
    icon: LucideIcon;
  }> = [
    {
      key: "suppliers",
      label: "Fournisseurs",
      emptyLabel: "Aucun fournisseur cartographié",
      icon: PackageOpen,
    },
    {
      key: "customers",
      label: "Clients",
      emptyLabel: "Aucun client cartographié",
      icon: Users,
    },
    {
      key: "competitors",
      label: "Concurrents",
      emptyLabel: "Aucun concurrent cartographié",
      icon: Swords,
    },
    {
      key: "partners",
      label: "Partenaires",
      emptyLabel: "Aucun partenaire cartographié",
      icon: Handshake,
    },
  ];
  const mappedCount = groups.reduce((total, group) => total + grouped[group.key].length, 0);
  const otherCount = relations.length - mappedCount;

  return (
    <section className="overflow-hidden rounded-lg border border-border bg-surface">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-4 py-3">
        <div>
          <div className="flex items-center gap-2">
            <Network size={16} className="text-accent" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-text">Paysage de l’entreprise</h2>
          </div>
          <p className="mt-1 text-xs text-text-faint">
            Chaîne de valeur structurée à partir des relations du graphe.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {companyNodeId && (
            <Link
              href={`/graph?focus=${companyNodeId}`}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-transparent px-3 text-xs font-medium text-text-muted transition-colors hover:bg-surface-2 hover:text-text"
            >
              <Share2 size={14} aria-hidden="true" /> Graphe
            </Link>
          )}
          <Button size="sm" variant="secondary" onClick={onAddRelation}>
            <Plus size={14} aria-hidden="true" /> Ajouter
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-px bg-border sm:grid-cols-2 xl:grid-cols-4">
        {groups.map((group) => {
          const Icon = group.icon;
          const items = grouped[group.key];
          const visibleItems = items.slice(0, 5);
          return (
            <div key={group.key} className="min-w-0 bg-surface px-4 py-3">
              <div className="flex items-center gap-2">
                <Icon size={15} className="text-text-faint" aria-hidden="true" />
                <h3 className="text-sm font-medium text-text">{group.label}</h3>
                <span className="ml-auto rounded-full bg-surface-2 px-2 py-0.5 text-[11px] tabular-nums text-text-muted">
                  {items.length}
                </span>
              </div>
              {visibleItems.length === 0 ? (
                <p className="mt-3 text-xs text-text-faint">{group.emptyLabel}</p>
              ) : (
                <ul className="mt-2 space-y-1.5">
                  {visibleItems.map((relation) => {
                    const href = relationHref(relation);
                    const content = (
                      <>
                        <span className="block truncate text-sm font-medium text-text transition-colors group-hover:text-accent">
                          {relation.otherLabel}
                        </span>
                        {relation.description && (
                          <span className="mt-0.5 block line-clamp-2 text-xs text-text-faint">
                            {relation.description}
                          </span>
                        )}
                      </>
                    );
                    return (
                      <li key={relation.id} className="rounded-md bg-surface-2/60 px-2.5 py-2">
                        {href ? (
                          <Link href={href} className="group block">
                            {content}
                          </Link>
                        ) : (
                          content
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
              {items.length > visibleItems.length && (
                <button
                  type="button"
                  onClick={onViewAll}
                  className="mt-2 text-xs font-medium text-accent hover:underline"
                >
                  +{items.length - visibleItems.length} autres
                </button>
              )}
            </div>
          );
        })}
      </div>

      {otherCount > 0 && (
        <button
          type="button"
          onClick={onViewAll}
          className="flex w-full items-center justify-between border-t border-border px-4 py-2.5 text-left text-xs text-text-muted transition-colors hover:bg-surface-2 hover:text-text"
        >
          <span>
            {otherCount} autre{otherCount > 1 ? "s" : ""} relation{otherCount > 1 ? "s" : ""}{" "}
            disponible{otherCount > 1 ? "s" : ""}
          </span>
          <ArrowRight size={13} aria-hidden="true" />
        </button>
      )}
    </section>
  );
}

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
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const [editOpen, setEditOpen] = React.useState(false);
  const [relOpen, setRelOpen] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const requestedTab = searchParams.get("tab");
  const tab: CompanyTab = isCompanyTab(requestedTab) ? requestedTab : "synthese";

  const keyFields = [
    company.businessOverview,
    company.productsAndServices,
    company.mainCustomers,
    company.mainSuppliers,
    company.competitors,
    company.competitiveAdvantage,
    company.reasonsToFollow,
    company.openQuestions,
    company.investmentThesis,
  ];
  const completedKeyFields = keyFields.filter((value) => !!value?.trim()).length;
  const supportingCoverage = [
    company.sources.length > 0,
    relations.length > 0,
    company.risks.length > 0,
    company.notes.length > 0,
  ].filter(Boolean).length;
  const coverageScore = Math.round(
    ((completedKeyFields + supportingCoverage) / (keyFields.length + 4)) * 100
  );
  const coverageLabel =
    coverageScore >= 75
      ? "Recherche bien étayée"
      : coverageScore >= 45
        ? "Recherche en construction"
        : "Fondations à compléter";

  const tabs = [
    { value: "synthese", label: `Synthèse · ${completedKeyFields}/${keyFields.length}` },
    { value: "these", label: "Thèse" },
    { value: "risques", label: `Risques · ${company.risks.length}` },
    { value: "relations", label: `Relations · ${relations.length}` },
    { value: "sources", label: `Sources · ${company.sources.length}` },
    { value: "notes", label: `Notes · ${company.notes.length}` },
    { value: "marche", label: "Marché" },
  ];

  function setTab(nextValue: string) {
    if (!isCompanyTab(nextValue)) return;
    const params = new URLSearchParams(searchParams.toString());
    if (nextValue === "synthese") params.delete("tab");
    else params.set("tab", nextValue);
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  const nextAction: {
    title: string;
    detail: string;
    tab?: CompanyTab;
    opensRelation?: boolean;
  } = !company.businessOverview?.trim()
    ? {
        title: "Décrire clairement l'activité",
        detail: "Pose le socle avant d'évaluer l'avantage concurrentiel.",
        tab: "synthese",
      }
    : !company.investmentThesis?.trim()
      ? {
          title: "Formuler la thèse d'investissement",
          detail: "Résume pourquoi l'opportunité existe et ce qui pourrait l'invalider.",
          tab: "these",
        }
      : relations.length === 0
        ? {
            title: "Cartographier la chaîne de valeur",
            detail: "Ajoute un fournisseur, un client ou un concurrent clé.",
            opensRelation: true,
          }
        : company.sources.length === 0
          ? {
              title: "Étayer la recherche avec une source",
              detail: "Relie une publication primaire ou un rapport récent.",
              tab: "sources",
            }
          : company.risks.length === 0
            ? {
                title: "Identifier le risque principal",
                detail: "Définis sa probabilité, son impact et le signal à surveiller.",
                tab: "risques",
              }
            : !company.openQuestions?.trim()
              ? {
                  title: "Lister les questions encore ouvertes",
                  detail: "Transforme les zones d'incertitude en prochaines recherches.",
                  tab: "synthese",
                }
              : company.notes.length === 0
                ? {
                    title: "Consigner la prochaine analyse",
                    detail: "Crée une note reliée à cette entreprise.",
                    tab: "notes",
                  }
                : {
                    title: "Revoir la thèse et ses preuves",
                    detail: "La base est solide : vérifie sa fraîcheur et ses invalidants.",
                    tab: "these",
                  };

  const counters: Array<{
    label: string;
    value: string | number;
    tab: CompanyTab;
    icon: LucideIcon;
  }> = [
    {
      label: "Champs clés",
      value: `${completedKeyFields}/${keyFields.length}`,
      tab: "synthese",
      icon: BookOpen,
    },
    { label: "Sources", value: company.sources.length, tab: "sources", icon: FileText },
    { label: "Relations", value: relations.length, tab: "relations", icon: Network },
    { label: "Risques", value: company.risks.length, tab: "risques", icon: ShieldAlert },
    { label: "Notes", value: company.notes.length, tab: "notes", icon: StickyNote },
  ];

  return (
    <div className="mx-auto w-full max-w-[1920px] space-y-5 p-4 sm:p-6">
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
              {company.peaEligible === true && (
                <span className="rounded-full border border-positive/40 bg-positive-soft px-2 py-0.5 text-[11px] font-medium text-positive">
                  PEA
                </span>
              )}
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

      <section
        aria-label="État de la recherche"
        className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(220px,0.75fr),minmax(0,2fr)]"
      >
        <div className="rounded-lg border border-border bg-surface p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-text-faint">
                Couverture
              </p>
              <p className="mt-1 text-sm font-medium text-text">{coverageLabel}</p>
            </div>
            <span className="text-2xl font-semibold tabular-nums tracking-tight text-text">
              {coverageScore}%
            </span>
          </div>
          <div
            role="progressbar"
            aria-label="Couverture de la recherche"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={coverageScore}
            className="mt-3 h-2 overflow-hidden rounded-full bg-surface-2"
          >
            <div
              className="h-full rounded-full bg-accent transition-[width] duration-300"
              style={{ width: `${coverageScore}%` }}
            />
          </div>
          <p className="mt-2 text-xs leading-relaxed text-text-faint">
            {completedKeyFields}/{keyFields.length} champs clés, plus les preuves et travaux liés.
          </p>
        </div>

        <div className="rounded-lg border border-border bg-surface p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-wide text-text-faint">
                Prochaine action suggérée
              </p>
              <p className="mt-1 font-medium text-text">{nextAction.title}</p>
              <p className="mt-0.5 text-sm text-text-muted">{nextAction.detail}</p>
            </div>
            <Button
              size="sm"
              variant="primary"
              onClick={() => {
                if (nextAction.opensRelation) setRelOpen(true);
                else if (nextAction.tab) setTab(nextAction.tab);
              }}
            >
              Continuer <ArrowRight size={14} aria-hidden="true" />
            </Button>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
            {counters.map((counter) => {
              const Icon = counter.icon;
              return (
                <button
                  key={counter.label}
                  type="button"
                  onClick={() => setTab(counter.tab)}
                  className="flex min-w-0 items-center gap-2 rounded-md border border-border bg-surface-2/60 px-3 py-2 text-left transition-colors hover:border-border-strong hover:bg-surface-2"
                >
                  <Icon size={15} className="flex-shrink-0 text-text-faint" aria-hidden="true" />
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold tabular-nums text-text">
                      {counter.value}
                    </span>
                    <span className="block truncate text-[11px] text-text-faint">
                      {counter.label}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <Tabs tabs={tabs} value={tab} onValueChange={setTab} />

      {/* Contenu */}
      {tab === "synthese" && (
        <div className="space-y-5">
          <RelationshipLandscape
            relations={relations}
            companyNodeId={companyNodeId}
            onAddRelation={() => setRelOpen(true)}
            onViewAll={() => setTab("relations")}
          />

          <section className="space-y-3">
            <div>
              <h2 className="text-sm font-semibold text-text">Analyse narrative</h2>
              <p className="mt-0.5 text-xs text-text-faint">
                Contexte, interprétation et questions qui complètent les relations structurées.
              </p>
            </div>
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
          </section>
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
              <Link
                href={`/graph?focus=${companyNodeId}`}
                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-surface-2 px-3 text-xs font-medium text-text transition-colors hover:border-border-strong hover:bg-border/60"
              >
                <Share2 size={14} aria-hidden="true" /> Voir dans le graphe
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

      {tab === "marche" &&
        (company.ticker ? (
          <CompanyMarketPanel
            companyId={company.id}
            companyName={company.name}
            symbol={company.ticker}
            positions={company.positions}
            watchlistItem={company.watchlistItems[0] ?? null}
          />
        ) : (
          <div className="rounded-lg border border-dashed border-border bg-surface/40 px-5 py-10 text-center">
            <p className="text-sm font-medium text-text">Aucun ticker renseigné</p>
            <p className="mx-auto mt-1 max-w-md text-sm text-text-muted">
              Ajoute un symbole de marché pour afficher le cours, l’historique et les informations
              de portefeuille.
            </p>
            <Button
              className="mt-4"
              size="sm"
              variant="secondary"
              onClick={() => setEditOpen(true)}
            >
              <Pencil size={14} aria-hidden="true" /> Renseigner le ticker
            </Button>
          </div>
        ))}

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
