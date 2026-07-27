"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  BookOpen,
  Building2,
  ExternalLink,
  FileCheck2,
  Layers,
  Library,
  Link2,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  StickyNote,
  Trash2,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { deleteSource } from "@/app/actions/source";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { LocalizedDate } from "@/components/i18n/LocalizedText";
import { NetworkMark } from "@/components/shared/NetworkMark";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { confidenceLabels, labelFor, sourceTypeLabels } from "@/components/i18n/domainLabels";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Dialog } from "@/components/ui/Dialog";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { useToast } from "@/components/ui/Toast";
import type {
  SourceLibraryItem,
  SourceLibraryOptions,
  SourceLibraryStats,
} from "@/lib/source-queries";
import { cn } from "@/lib/utils";
import { SourceForm } from "./SourceForm";

const copyByLocale = {
  fr: {
    title: "Bibliothèque de sources",
    subtitle:
      "Centralise les publications, documents et signaux qui étayent ta recherche d'investissement.",
    add: "Ajouter une source",
    search: "Rechercher un titre, auteur, société, thème…",
    allTypes: "Tous les types",
    allConfidence: "Toute confiance",
    reset: "Réinitialiser",
    total: "Sources enregistrées",
    withLinks: "avec un lien consultable",
    contextualized: "Contextualisées",
    unlinked: "sans contexte de recherche",
    analyzed: "Analysées",
    analysisCoverage: "avec un enseignement personnel",
    reliable: "Confiance forte",
    reliableDetail: "sources jugées très fiables",
    coverage: "Couverture",
    companies: "sociétés",
    themes: "thèmes",
    result: "résultat",
    results: "résultats",
    displayed: "affichées",
    showMore: "Afficher plus de sources",
    published: "Publié le",
    accessed: "Consulté le",
    edit: "Modifier",
    remove: "Supprimer",
    newSource: "Nouvelle source",
    newDescription: "Ajoute la publication puis relie-la à ton contexte de recherche.",
    editSource: "Modifier la source",
    deleteTitle: "Supprimer cette source ?",
    deleteDescription: "La publication sera retirée de la bibliothèque et des fiches associées.",
    deleted: "Source supprimée.",
    emptyTitle: "Ta bibliothèque est vide",
    emptyDescription:
      "Enregistre ici rapports, publications financières, articles et analyses sectorielles.",
    noMatchTitle: "Aucune source ne correspond",
    noMatchDescription: "Essaie un autre terme ou réinitialise les filtres.",
  },
  en: {
    title: "Source library",
    subtitle:
      "Centralize the publications, documents, and signals supporting your investment research.",
    add: "Add source",
    search: "Search title, author, company, theme…",
    allTypes: "All types",
    allConfidence: "Any confidence",
    reset: "Reset",
    total: "Saved sources",
    withLinks: "with a link to open",
    contextualized: "Contextualized",
    unlinked: "without research context",
    analyzed: "Analyzed",
    analysisCoverage: "with a personal takeaway",
    reliable: "High confidence",
    reliableDetail: "sources considered highly reliable",
    coverage: "Coverage",
    companies: "companies",
    themes: "themes",
    result: "result",
    results: "results",
    displayed: "shown",
    showMore: "Show more sources",
    published: "Published",
    accessed: "Accessed",
    edit: "Edit",
    remove: "Delete",
    newSource: "New source",
    newDescription: "Add the publication, then connect it to your research context.",
    editSource: "Edit source",
    deleteTitle: "Delete this source?",
    deleteDescription: "The publication will be removed from the library and linked records.",
    deleted: "Source deleted.",
    emptyTitle: "Your library is empty",
    emptyDescription:
      "Save annual reports, financial releases, articles, and industry research here.",
    noMatchTitle: "No sources match",
    noMatchDescription: "Try another term or reset the filters.",
  },
  de: {
    title: "Quellenbibliothek",
    subtitle: "Bündele Publikationen, Dokumente und Signale für deine Investmentrecherche.",
    add: "Quelle hinzufügen",
    search: "Titel, Autor, Unternehmen oder Thema suchen…",
    allTypes: "Alle Typen",
    allConfidence: "Alle Vertrauensstufen",
    reset: "Zurücksetzen",
    total: "Gespeicherte Quellen",
    withLinks: "mit aufrufbarem Link",
    contextualized: "Eingeordnet",
    unlinked: "ohne Recherchekontext",
    analyzed: "Analysiert",
    analysisCoverage: "mit persönlicher Kernaussage",
    reliable: "Hohes Vertrauen",
    reliableDetail: "als sehr verlässlich eingestufte Quellen",
    coverage: "Abdeckung",
    companies: "Unternehmen",
    themes: "Themen",
    result: "Ergebnis",
    results: "Ergebnisse",
    displayed: "angezeigt",
    showMore: "Mehr Quellen anzeigen",
    published: "Veröffentlicht",
    accessed: "Abgerufen",
    edit: "Bearbeiten",
    remove: "Löschen",
    newSource: "Neue Quelle",
    newDescription: "Füge die Publikation hinzu und verknüpfe sie mit deinem Recherchekontext.",
    editSource: "Quelle bearbeiten",
    deleteTitle: "Diese Quelle löschen?",
    deleteDescription:
      "Die Publikation wird aus der Bibliothek und den verknüpften Einträgen entfernt.",
    deleted: "Quelle gelöscht.",
    emptyTitle: "Deine Bibliothek ist leer",
    emptyDescription:
      "Speichere hier Geschäftsberichte, Finanzmeldungen, Artikel und Branchenanalysen.",
    noMatchTitle: "Keine passende Quelle",
    noMatchDescription: "Versuche einen anderen Begriff oder setze die Filter zurück.",
  },
} as const;

const sourceTypeValues = [
  "RAPPORT_ANNUEL",
  "PRESENTATION_INVESTISSEURS",
  "PUBLICATION_FINANCIERE",
  "ARTICLE",
  "VIDEO",
  "PODCAST",
  "RAPPORT_SECTORIEL",
  "AUTRE",
];

const confidenceValues = ["FAIBLE", "MOYENNE", "FORTE"];
const PAGE_SIZE = 24;

function percent(value: number, total: number, locale: string) {
  if (total === 0) return "0 %";
  return new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 }).format(
    value / total
  );
}

function hostOf(url: string | null) {
  if (!url) return null;
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}

function confidenceTone(confidence: string): BadgeTone {
  if (confidence === "FORTE") return "positive";
  if (confidence === "FAIBLE") return "negative";
  return "neutral";
}

function StatCard({
  icon: Icon,
  label,
  value,
  detail,
}: {
  icon: LucideIcon;
  label: string;
  value: React.ReactNode;
  detail: React.ReactNode;
}) {
  return (
    <Card className="min-w-0 px-4 py-3.5">
      <div className="flex items-start gap-3">
        <span className="rounded-md border border-border bg-surface-2 p-2 text-accent">
          <Icon size={16} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-medium text-text-muted">{label}</p>
          <p className="mt-0.5 text-xl font-semibold tabular-nums text-text">{value}</p>
          <p className="mt-0.5 truncate text-xs text-text-faint">{detail}</p>
        </div>
      </div>
    </Card>
  );
}

function AssociationLinks({
  source,
  emptyLabel,
}: {
  source: SourceLibraryItem;
  emptyLabel: string;
}) {
  if (!source.company && !source.theme && !source.note) {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-text-faint">
        <Link2 size={12} aria-hidden="true" /> {emptyLabel}
      </span>
    );
  }

  return (
    <div className="flex flex-wrap gap-1.5">
      {source.company && (
        <Link
          href={`/companies/${source.company.id}`}
          className="inline-flex items-center gap-1 rounded-md border border-border bg-surface-2 px-2 py-1 text-xs text-text-muted hover:border-border-strong hover:text-text"
        >
          <Building2 size={12} aria-hidden="true" />
          <span className="max-w-44 truncate">{source.company.name}</span>
        </Link>
      )}
      {source.theme && (
        <Link
          href={`/themes/${source.theme.id}`}
          className="inline-flex items-center gap-1 rounded-md border border-border bg-surface-2 px-2 py-1 text-xs text-text-muted hover:border-border-strong hover:text-text"
        >
          <Layers size={12} aria-hidden="true" />
          <span className="max-w-44 truncate">{source.theme.name}</span>
        </Link>
      )}
      {source.note && (
        <Link
          href={`/notes/${source.note.id}`}
          className="inline-flex items-center gap-1 rounded-md border border-border bg-surface-2 px-2 py-1 text-xs text-text-muted hover:border-border-strong hover:text-text"
        >
          <StickyNote size={12} aria-hidden="true" />
          <span className="max-w-56 truncate">{source.note.title}</span>
        </Link>
      )}
    </div>
  );
}

export function SourceLibrary({
  sources,
  stats,
  options,
}: {
  sources: SourceLibraryItem[];
  stats: SourceLibraryStats;
  options: SourceLibraryOptions;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { locale } = useLanguage();
  const { toast } = useToast();
  const copy = copyByLocale[locale];
  const localeTag = locale === "fr" ? "fr-FR" : locale === "de" ? "de-DE" : "en-GB";
  const queryParam = params.get("q") ?? "";
  const focusedSourceId = params.get("source");
  const type = params.get("type") ?? "";
  const confidence = params.get("confidence") ?? "";
  const [query, setQuery] = React.useState(queryParam);
  const [adding, setAdding] = React.useState(false);
  const [editing, setEditing] = React.useState<SourceLibraryItem | null>(null);
  const [toDelete, setToDelete] = React.useState<SourceLibraryItem | null>(null);
  const [visibleCount, setVisibleCount] = React.useState(PAGE_SIZE);
  const [, startTransition] = React.useTransition();

  const visibleSources = React.useMemo(() => {
    const firstPage = sources.slice(0, visibleCount);
    if (!focusedSourceId || firstPage.some((source) => source.id === focusedSourceId)) {
      return firstPage;
    }
    const focused = sources.find((source) => source.id === focusedSourceId);
    return focused ? [...firstPage, focused] : firstPage;
  }, [focusedSourceId, sources, visibleCount]);

  const updateParam = React.useCallback(
    (key: string, value: string) => {
      const next = new URLSearchParams(params.toString());
      if (value) next.set(key, value);
      else next.delete(key);
      const suffix = next.toString();
      startTransition(() => router.replace(suffix ? `${pathname}?${suffix}` : pathname));
    },
    [params, pathname, router]
  );

  React.useEffect(() => setQuery(queryParam), [queryParam]);

  React.useEffect(() => setVisibleCount(PAGE_SIZE), [queryParam, type, confidence]);

  React.useEffect(() => {
    if (query === queryParam) return;
    const handle = setTimeout(() => updateParam("q", query.trim()), 250);
    return () => clearTimeout(handle);
  }, [query, queryParam, updateParam]);

  React.useEffect(() => {
    if (!focusedSourceId || !visibleSources.some((source) => source.id === focusedSourceId)) return;
    const handle = window.setTimeout(() => {
      document.getElementById(`source-${focusedSourceId}`)?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }, 80);
    return () => window.clearTimeout(handle);
  }, [focusedSourceId, visibleSources]);

  const hasFilters = !!(queryParam || type || confidence);

  function resetFilters() {
    setQuery("");
    startTransition(() => router.replace(pathname));
  }

  return (
    <div className="mx-auto w-full max-w-[1500px] space-y-6 p-4 sm:p-6 lg:p-7">
      <PageHeader
        title={copy.title}
        subtitle={copy.subtitle}
        actions={
          <Button variant="primary" onClick={() => setAdding(true)}>
            <Plus size={15} /> {copy.add}
          </Button>
        }
      />

      <section aria-label={copy.coverage} className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard
          icon={Library}
          label={copy.total}
          value={stats.total}
          detail={`${stats.withUrl} ${copy.withLinks}`}
        />
        <StatCard
          icon={Link2}
          label={copy.contextualized}
          value={percent(stats.linked, stats.total, localeTag)}
          detail={`${stats.unlinked} ${copy.unlinked}`}
        />
        <StatCard
          icon={FileCheck2}
          label={copy.analyzed}
          value={percent(stats.withAnalysis, stats.total, localeTag)}
          detail={copy.analysisCoverage}
        />
        <StatCard
          icon={ShieldCheck}
          label={copy.reliable}
          value={stats.highConfidence}
          detail={copy.reliableDetail}
        />
      </section>

      <div className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-3 lg:flex-row lg:items-center">
        <div className="relative min-w-0 flex-1 lg:max-w-xl">
          <Search
            size={15}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-faint"
            aria-hidden="true"
          />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={copy.search}
            aria-label={copy.search}
            className="pl-9"
          />
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <Select
            value={type}
            onChange={(event) => updateParam("type", event.target.value)}
            placeholder={copy.allTypes}
            aria-label={copy.allTypes}
            className="sm:min-w-48"
            options={sourceTypeValues.map((value) => ({
              value,
              label: labelFor(sourceTypeLabels, locale, value),
            }))}
          />
          <Select
            value={confidence}
            onChange={(event) => updateParam("confidence", event.target.value)}
            placeholder={copy.allConfidence}
            aria-label={copy.allConfidence}
            className="sm:min-w-40"
            options={confidenceValues.map((value) => ({
              value,
              label: labelFor(confidenceLabels, locale, value),
            }))}
          />
        </div>
        {hasFilters && (
          <Button variant="ghost" size="sm" onClick={resetFilters} className="justify-center">
            <RotateCcw size={13} /> {copy.reset}
          </Button>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-text-faint">
        <span>
          {sources.length} {sources.length === 1 ? copy.result : copy.results}
          {sources.length > visibleSources.length &&
            ` · ${visibleSources.length} ${copy.displayed}`}
        </span>
        <span>
          {copy.coverage}: {stats.companiesCovered} {copy.companies} · {stats.themesCovered}{" "}
          {copy.themes}
        </span>
      </div>

      {sources.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title={hasFilters ? copy.noMatchTitle : copy.emptyTitle}
          description={hasFilters ? copy.noMatchDescription : copy.emptyDescription}
          action={
            hasFilters ? (
              <Button variant="secondary" onClick={resetFilters}>
                <RotateCcw size={14} /> {copy.reset}
              </Button>
            ) : (
              <Button variant="primary" onClick={() => setAdding(true)}>
                <Plus size={14} /> {copy.add}
              </Button>
            )
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
            {visibleSources.map((source) => {
              const host = hostOf(source.url);
              return (
                <Card
                  key={source.id}
                  id={`source-${source.id}`}
                  className={cn(
                    "flex min-w-0 flex-col p-4 transition-all hover:border-border-strong",
                    focusedSourceId === source.id &&
                      "border-accent/70 bg-accent-soft/20 ring-2 ring-accent/30"
                  )}
                >
                  <div className="flex items-start gap-3">
                    <NetworkMark
                      name={source.author ?? host ?? source.title}
                      ticker={host}
                      url={source.url}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone="accent">
                          {labelFor(sourceTypeLabels, locale, source.type)}
                        </Badge>
                        <Badge tone={confidenceTone(source.confidence)}>
                          {labelFor(confidenceLabels, locale, source.confidence)}
                        </Badge>
                      </div>
                      <h2 className="mt-2 text-base font-semibold leading-snug text-text">
                        {source.url ? (
                          <a
                            href={source.url}
                            target="_blank"
                            rel="noreferrer noopener"
                            className="inline-flex max-w-full items-start gap-1.5 hover:text-accent"
                          >
                            <span>{source.title}</span>
                            <ExternalLink
                              size={13}
                              className="mt-1 flex-shrink-0"
                              aria-hidden="true"
                            />
                          </a>
                        ) : (
                          source.title
                        )}
                      </h2>
                      <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-text-faint">
                        {source.author && <span>{source.author}</span>}
                        {host && <span>{host}</span>}
                        {source.publishedAt && (
                          <span>
                            {copy.published} <LocalizedDate value={source.publishedAt} />
                          </span>
                        )}
                        <span>
                          {copy.accessed} <LocalizedDate value={source.accessedAt} />
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-shrink-0 gap-0.5">
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => setEditing(source)}
                        aria-label={`${copy.edit} ${source.title}`}
                        title={copy.edit}
                        className="h-8 w-8"
                      >
                        <Pencil size={14} />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => setToDelete(source)}
                        aria-label={`${copy.remove} ${source.title}`}
                        title={copy.remove}
                        className="h-8 w-8 hover:text-negative"
                      >
                        <Trash2 size={14} />
                      </Button>
                    </div>
                  </div>

                  {source.comment && (
                    <p className="mt-3 line-clamp-3 whitespace-pre-line text-sm leading-relaxed text-text-muted">
                      {source.comment}
                    </p>
                  )}

                  <div className="mt-auto pt-4">
                    <AssociationLinks source={source} emptyLabel={copy.unlinked} />
                  </div>
                </Card>
              );
            })}
          </div>
          {visibleSources.length < sources.length && (
            <div className="flex justify-center pt-2">
              <Button
                variant="secondary"
                onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
              >
                {copy.showMore}
              </Button>
            </div>
          )}
        </>
      )}

      <Dialog
        open={adding}
        onClose={() => setAdding(false)}
        title={copy.newSource}
        description={copy.newDescription}
        className="max-w-3xl"
      >
        <SourceForm associationOptions={options} onDone={() => setAdding(false)} />
      </Dialog>

      <Dialog
        open={!!editing}
        onClose={() => setEditing(null)}
        title={copy.editSource}
        className="max-w-3xl"
      >
        {editing && (
          <SourceForm
            key={editing.id}
            source={editing}
            associationOptions={options}
            onDone={() => setEditing(null)}
          />
        )}
      </Dialog>

      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        title={copy.deleteTitle}
        description={copy.deleteDescription}
        onConfirm={async () => {
          if (!toDelete) return;
          const result = await deleteSource(toDelete.id);
          if (result.ok) {
            toast(copy.deleted);
            router.refresh();
          } else {
            toast(result.error, "error");
          }
        }}
      />
    </div>
  );
}
