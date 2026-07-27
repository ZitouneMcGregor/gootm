"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight,
  BookOpenCheck,
  CalendarClock,
  ChevronDown,
  FileCheck2,
  Globe,
  Handshake,
  MoreHorizontal,
  Network,
  PackageOpen,
  Pencil,
  Plus,
  Share2,
  ShieldAlert,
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
import { Dropdown, DropdownItem } from "@/components/ui/Dropdown";
import { Tabs } from "@/components/ui/Tabs";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { CompanyStatusBadge, ConvictionBadge } from "@/components/shared/Badges";
import { NetworkMark } from "@/components/shared/NetworkMark";
import { MarkdownSection } from "@/components/shared/MarkdownSection";
import { RelationsList } from "@/components/shared/RelationsList";
import { SourcesList } from "@/components/sources/SourcesList";
import { RisksList } from "./RisksList";
import { NotesMiniList } from "@/components/notes/NotesMiniList";
import { NewNoteButton } from "@/components/notes/NewNoteButton";
import { CompanyForm } from "./CompanyForm";
import { RelationForm, type NodeOption } from "@/components/graph/RelationForm";
import { CompanyMarketPanel } from "./CompanyMarketPanel";
import { DecisionJournal, type DecisionJournalEntry } from "@/components/companies/DecisionJournal";
import { useToast } from "@/components/ui/Toast";

type FullCompany = CompanyView & {
  notes: Note[];
  sources: Source[];
  risks: Risk[];
  positions: PortfolioPosition[];
  watchlistItems: WatchlistItem[];
  decisions: DecisionJournalEntry[];
};

const THESIS_TEMPLATE = `# Thèse d'investissement

## Pourquoi cette entreprise est intéressante

## Pourquoi maintenant

## Ce que le marché pourrait sous-estimer

## Avantages concurrentiels

## Catalyseurs

## Éléments qui invalideraient la thèse
`;

type CompanyTab = "decision" | "sources" | "relations" | "notes" | "marche";

const COMPANY_TABS = new Set<CompanyTab>(["decision", "relations", "sources", "notes", "marche"]);

function normalizeCompanyTab(value: string | null): CompanyTab {
  if (!value || value === "synthese" || value === "these" || value === "risques") {
    return "decision";
  }
  return COMPANY_TABS.has(value as CompanyTab) ? (value as CompanyTab) : "decision";
}

const PRIMARY_SOURCE_TYPES = new Set([
  "RAPPORT_ANNUEL",
  "PRESENTATION_INVESTISSEURS",
  "PUBLICATION_FINANCIERE",
]);

const SOURCE_FRESHNESS_MS = 548 * 24 * 60 * 60 * 1000;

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
  onViewAll?: () => void;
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
    icon: LucideIcon;
  }> = [
    {
      key: "suppliers",
      label: "Fournisseurs",
      icon: PackageOpen,
    },
    {
      key: "customers",
      label: "Clients",
      icon: Users,
    },
    {
      key: "competitors",
      label: "Concurrents",
      icon: Swords,
    },
    {
      key: "partners",
      label: "Partenaires",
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

      <div className="grid grid-cols-2 gap-px bg-border xl:grid-cols-4">
        {groups.map((group) => {
          const Icon = group.icon;
          const items = grouped[group.key];
          const visibleItems = items.slice(0, 3);
          return (
            <div key={group.key} className="min-w-0 bg-surface px-3 py-3 sm:px-4">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <Icon size={15} className="flex-shrink-0 text-text-faint" aria-hidden="true" />
                <h3 className="min-w-0 truncate text-sm font-medium text-text">{group.label}</h3>
                <span className="ml-auto flex-shrink-0 rounded-full bg-surface-2 px-2 py-0.5 text-[11px] tabular-nums text-text-muted">
                  {items.length}
                </span>
              </div>
              {visibleItems.length > 0 && (
                <ul className="mt-2 divide-y divide-border/70">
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
                      <li key={relation.id} className="py-2 first:pt-0 last:pb-0">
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
              {items.length > visibleItems.length && onViewAll && (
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

      {otherCount > 0 && onViewAll && (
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
  const tab = normalizeCompanyTab(requestedTab);

  const primarySources = company.sources.filter((source) => PRIMARY_SOURCE_TYPES.has(source.type));
  const freshSources = company.sources.filter((source) => {
    const referenceDate = source.publishedAt ?? source.accessedAt;
    return Date.now() - new Date(referenceDate).getTime() <= SOURCE_FRESHNESS_MS;
  });
  const highConfidenceSources = company.sources.filter((source) => source.confidence === "FORTE");
  const activeRisks = company.risks.filter((risk) => risk.status === "ACTIF");

  const readinessChecks = [
    {
      label: "Thèse formulée",
      weight: 20,
      done: !!company.investmentThesis?.trim(),
      tab: "decision" as const,
    },
    {
      label: "Avantage et suivi explicités",
      weight: 10,
      done: !!company.competitiveAdvantage?.trim() && !!company.reasonsToFollow?.trim(),
      tab: "decision" as const,
    },
    {
      label: "Questions ouvertes",
      weight: 10,
      done: !!company.openQuestions?.trim(),
      tab: "decision" as const,
    },
    {
      label: "Sources primaires",
      weight: 15,
      done: primarySources.length > 0,
      tab: "sources" as const,
    },
    {
      label: "Preuves récentes",
      weight: 10,
      done: freshSources.length > 0,
      tab: "sources" as const,
    },
    {
      label: "Risques actifs documentés",
      weight: 15,
      done: activeRisks.length > 0,
      tab: "decision" as const,
    },
    {
      label: "Écosystème structuré",
      weight: 10,
      done: relations.length >= 2,
      tab: "relations" as const,
    },
    {
      label: "Décision datée",
      weight: 10,
      done: company.decisions.length > 0,
      tab: "decision" as const,
    },
  ];
  const readinessScore = readinessChecks.reduce(
    (score, check) => score + (check.done ? check.weight : 0),
    0
  );
  const readinessLabel =
    readinessScore >= 80
      ? "Prête à être challengée"
      : readinessScore >= 50
        ? "Décision à consolider"
        : "Recherche encore fragile";
  const missingChecks = readinessChecks.filter((check) => !check.done);

  const tabs = [
    { value: "decision", label: "Décision" },
    { value: "sources", label: `Preuves · ${company.sources.length} sources` },
    { value: "relations", label: `Écosystème · ${relations.length} relations` },
    { value: "notes", label: `Notes · ${company.notes.length}` },
    { value: "marche", label: "Marché" },
  ];

  function setTab(nextValue: string) {
    if (!COMPANY_TABS.has(nextValue as CompanyTab)) return;
    const params = new URLSearchParams(searchParams.toString());
    if (nextValue === "decision") params.delete("tab");
    else params.set("tab", nextValue);
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  const nextAction: {
    title: string;
    detail: string;
    tab?: CompanyTab;
    opensRelation?: boolean;
  } = !company.investmentThesis?.trim()
    ? {
        title: "Formuler la thèse d'investissement",
        detail: "Résume pourquoi l'opportunité existe et ce qui pourrait l'invalider.",
        tab: "decision",
      }
    : primarySources.length === 0
      ? {
          title: "Ajouter une preuve primaire",
          detail:
            "Relie un rapport annuel, une présentation investisseurs ou une publication financière.",
          tab: "sources",
        }
      : freshSources.length === 0
        ? {
            title: "Rafraîchir les preuves",
            detail: "La décision manque d'une source récente et datée.",
            tab: "sources",
          }
        : activeRisks.length === 0
          ? {
              title: "Identifier le risque principal",
              detail: "Définis sa probabilité, son impact et le signal à surveiller.",
              tab: "decision",
            }
          : relations.length < 2
            ? {
                title: "Structurer l'écosystème",
                detail: "Ajoute au moins deux relations utiles à la décision.",
                opensRelation: true,
              }
            : !company.openQuestions?.trim()
              ? {
                  title: "Lister les questions encore ouvertes",
                  detail: "Transforme les incertitudes en prochaines recherches vérifiables.",
                  tab: "decision",
                }
              : company.decisions.length === 0
                ? {
                    title: "Consigner la décision",
                    detail:
                      "Fige le raisonnement, la valorisation et les invalidants à la date du jour.",
                    tab: "decision",
                  }
                : company.notes.length === 0
                  ? {
                      title: "Consigner la prochaine analyse",
                      detail: "Crée une note reliée à cette entreprise.",
                      tab: "notes",
                    }
                  : {
                      title: "Challenger la décision",
                      detail:
                        "La base est exploitable : confronte la thèse aux risques et aux preuves contraires.",
                      tab: "decision",
                    };

  return (
    <div className="mx-auto w-full max-w-[1500px] space-y-5 p-4 sm:p-6 lg:p-7">
      {/* En-tête */}
      <div className="space-y-3">
        <Link href="/companies" className="text-xs text-text-faint hover:text-text">
          ← Entreprises
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-start gap-3">
            <NetworkMark
              name={company.name}
              ticker={company.ticker}
              url={company.website}
              size="lg"
              className="mt-0.5"
            />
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
                {company.sector && (
                  <span className="text-sm text-text-muted">{company.sector}</span>
                )}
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
          </div>
          <div className="flex flex-shrink-0 flex-wrap items-center gap-2">
            <NewNoteButton companyId={company.id} variant="primary" label="Créer une note" />
            <Button size="sm" variant="secondary" onClick={() => setRelOpen(true)}>
              <Plus size={14} /> Relation
            </Button>
            <Dropdown
              trigger={
                <Button size="sm" variant="secondary" aria-label="Plus d’actions">
                  <MoreHorizontal size={15} />
                </Button>
              }
            >
              <DropdownItem onClick={() => setEditOpen(true)}>
                <Pencil size={14} /> Modifier l’entreprise
              </DropdownItem>
              <DropdownItem
                onClick={() => setDeleteOpen(true)}
                className="text-negative hover:text-negative"
              >
                <Trash2 size={14} /> Supprimer
              </DropdownItem>
            </Dropdown>
          </div>
        </div>
      </div>

      <section
        aria-label="Préparation à la décision"
        className="grid grid-cols-1 overflow-hidden rounded-lg border border-border bg-surface lg:grid-cols-[minmax(220px,0.8fr)_minmax(260px,1fr)_minmax(360px,1.35fr)]"
      >
        <div className="border-b border-border px-4 py-3 lg:border-b-0 lg:border-r">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-text-faint">
                Préparation
              </p>
              <p className="mt-1 text-sm font-medium text-text">{readinessLabel}</p>
            </div>
            <span className="text-2xl font-semibold tabular-nums tracking-tight text-text">
              {readinessScore}%
            </span>
          </div>
          <div
            role="progressbar"
            aria-label="Préparation à la décision"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={readinessScore}
            className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-surface-2"
          >
            <div
              className="h-full rounded-full bg-accent transition-[width] duration-300"
              style={{ width: `${readinessScore}%` }}
            />
          </div>
        </div>

        <div className="border-b border-border px-4 py-3 lg:border-b-0 lg:border-r">
          <p className="text-xs font-medium uppercase tracking-wide text-text-faint">
            Qualité des preuves
          </p>
          <div className="mt-2 grid grid-cols-3 gap-3">
            <div>
              <p className="text-lg font-semibold tabular-nums text-text">
                {primarySources.length}
              </p>
              <p className="text-[11px] text-text-faint">primaires</p>
            </div>
            <div>
              <p className="text-lg font-semibold tabular-nums text-text">{freshSources.length}</p>
              <p className="text-[11px] text-text-faint">récentes</p>
            </div>
            <div>
              <p className="text-lg font-semibold tabular-nums text-text">
                {highConfidenceSources.length}
              </p>
              <p className="text-[11px] text-text-faint">fortes</p>
            </div>
          </div>
        </div>

        <div className="px-4 py-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-wide text-text-faint">
                Prochaine action
              </p>
              <p className="mt-1 font-medium text-text">{nextAction.title}</p>
              <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-text-muted">
                {nextAction.detail}
              </p>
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
        </div>
      </section>

      <Tabs
        tabs={tabs}
        value={tab}
        onValueChange={setTab}
        className="sticky top-2 z-20 bg-bg/90 shadow-sm backdrop-blur-md"
      />

      {/* Contenu */}
      {tab === "decision" && (
        <div className="space-y-5">
          <section className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(280px,0.7fr)]">
            <MarkdownSection
              title="Thèse d'investissement"
              value={company.investmentThesis}
              entityId={company.id}
              field="investmentThesis"
              action={updateCompanyField}
              attachmentTarget={{ companyId: company.id }}
              emptyLabel="Aucune thèse n’est encore formulée. Le modèle sert de point de départ, pas de contenu enregistré."
              starterTemplate={THESIS_TEMPLATE}
              minRows={18}
              featured
            />

            <aside className="rounded-lg border border-border bg-surface p-4">
              <div className="flex items-center gap-2">
                <BookOpenCheck size={16} className="text-accent" aria-hidden="true" />
                <h2 className="text-sm font-semibold text-text">Lecture de la décision</h2>
              </div>
              <dl className="mt-4 space-y-3 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-text-muted">Conviction</dt>
                  <dd>
                    <ConvictionBadge conviction={company.conviction} />
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-text-muted">Risques actifs</dt>
                  <dd className="font-medium tabular-nums text-text">{activeRisks.length}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-text-muted">Preuves primaires</dt>
                  <dd className="font-medium tabular-nums text-text">{primarySources.length}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-text-muted">Relations structurées</dt>
                  <dd className="font-medium tabular-nums text-text">{relations.length}</dd>
                </div>
              </dl>
              {missingChecks.length > 0 && (
                <div className="mt-4 border-t border-border pt-3">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-text-faint">
                    À consolider
                  </p>
                  <ul className="mt-2 space-y-1.5">
                    {missingChecks.slice(0, 4).map((check) => (
                      <li key={check.label}>
                        {check.tab === tab ? (
                          <span className="flex items-center gap-2 text-xs text-text-muted">
                            <span
                              className="h-1.5 w-1.5 rounded-full bg-text-faint"
                              aria-hidden="true"
                            />
                            {check.label}
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setTab(check.tab)}
                            className="flex w-full items-center gap-2 text-left text-xs text-text-muted hover:text-text"
                          >
                            <ArrowRight size={12} className="text-text-faint" aria-hidden="true" />
                            {check.label}
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </aside>
          </section>

          <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <MarkdownSection
              title="Avantage concurrentiel"
              value={company.competitiveAdvantage}
              entityId={company.id}
              field="competitiveAdvantage"
              action={updateCompanyField}
              attachmentTarget={{ companyId: company.id }}
              minRows={7}
            />
            <MarkdownSection
              title="Pourquoi la suivre"
              value={company.reasonsToFollow}
              entityId={company.id}
              field="reasonsToFollow"
              action={updateCompanyField}
              attachmentTarget={{ companyId: company.id }}
              minRows={7}
            />
            <MarkdownSection
              title="Questions et invalidants à vérifier"
              value={company.openQuestions}
              entityId={company.id}
              field="openQuestions"
              action={updateCompanyField}
              attachmentTarget={{ companyId: company.id }}
              minRows={8}
              className="lg:col-span-2"
            />
          </section>

          <DecisionJournal companyId={company.id} entries={company.decisions} />

          <section className="space-y-3">
            <div>
              <h2 className="text-sm font-semibold text-text">
                Risques et signaux de surveillance
              </h2>
              <p className="mt-0.5 text-xs text-text-faint">
                Les risques actifs font partie de la décision, pas d’une annexe séparée.
              </p>
            </div>
            <RisksList risks={company.risks} companyId={company.id} />
          </section>
        </div>
      )}

      {tab === "relations" && (
        <div className="space-y-5">
          <RelationshipLandscape
            relations={relations}
            companyNodeId={companyNodeId}
            onAddRelation={() => setRelOpen(true)}
          />
          <RelationsList relations={relations} />

          <details className="group overflow-hidden rounded-lg border border-border bg-surface">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3">
              <div>
                <p className="text-sm font-semibold text-text">Contexte narratif de l’écosystème</p>
                <p className="mt-0.5 text-xs text-text-faint">
                  Les relations ci-dessus restent la source de vérité ; ces champs servent à les
                  interpréter.
                </p>
              </div>
              <ChevronDown
                size={16}
                className="shrink-0 text-text-faint transition-transform group-open:rotate-180"
                aria-hidden="true"
              />
            </summary>
            <div className="grid grid-cols-1 gap-4 border-t border-border p-4 lg:grid-cols-2">
              <MarkdownSection
                title="Description de l’activité"
                value={company.businessOverview}
                entityId={company.id}
                field="businessOverview"
                action={updateCompanyField}
                attachmentTarget={{ companyId: company.id }}
              />
              <MarkdownSection
                title="Produits et services"
                value={company.productsAndServices}
                entityId={company.id}
                field="productsAndServices"
                action={updateCompanyField}
                attachmentTarget={{ companyId: company.id }}
              />
              <MarkdownSection
                title="Lecture des clients"
                value={company.mainCustomers}
                entityId={company.id}
                field="mainCustomers"
                action={updateCompanyField}
                attachmentTarget={{ companyId: company.id }}
                emptyLabel="Ajoute ici l’interprétation des dépendances clients, pas une seconde liste d’entreprises."
              />
              <MarkdownSection
                title="Lecture des fournisseurs"
                value={company.mainSuppliers}
                entityId={company.id}
                field="mainSuppliers"
                action={updateCompanyField}
                attachmentTarget={{ companyId: company.id }}
                emptyLabel="Ajoute ici l’interprétation des dépendances fournisseurs."
              />
              <MarkdownSection
                title="Lecture de la concurrence"
                value={company.competitors}
                entityId={company.id}
                field="competitors"
                action={updateCompanyField}
                attachmentTarget={{ companyId: company.id }}
                emptyLabel="Ajoute ici la dynamique concurrentielle ; les acteurs se gèrent dans Relations."
                className="lg:col-span-2"
              />
            </div>
          </details>
        </div>
      )}

      {tab === "sources" && (
        <div className="space-y-4">
          <section className="grid grid-cols-2 overflow-hidden rounded-lg border border-border bg-surface md:grid-cols-4">
            {[
              {
                label: "Sources",
                value: company.sources.length,
                detail: "preuves reliées",
                icon: FileCheck2,
              },
              {
                label: "Primaires",
                value: primarySources.length,
                detail: "documents de référence",
                icon: BookOpenCheck,
              },
              {
                label: "Récentes",
                value: freshSources.length,
                detail: "moins de 18 mois",
                icon: CalendarClock,
              },
              {
                label: "Confiance forte",
                value: highConfidenceSources.length,
                detail: "appréciation explicite",
                icon: ShieldAlert,
              },
            ].map((metric, index) => {
              const Icon = metric.icon;
              return (
                <div
                  key={metric.label}
                  className={`p-4 ${
                    index % 2 === 1 ? "border-l border-border" : ""
                  } ${index > 0 ? "md:border-l md:border-border" : ""} ${
                    index > 1 ? "border-t border-border md:border-t-0" : ""
                  }`}
                >
                  <div className="flex items-center gap-2 text-xs text-text-muted">
                    <Icon size={14} className="text-accent" aria-hidden="true" />
                    {metric.label}
                  </div>
                  <p className="mt-2 text-2xl font-semibold tabular-nums text-text">
                    {metric.value}
                  </p>
                  <p className="mt-0.5 text-[11px] text-text-faint">{metric.detail}</p>
                </div>
              );
            })}
          </section>
          <SourcesList sources={company.sources} companyId={company.id} />
        </div>
      )}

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
