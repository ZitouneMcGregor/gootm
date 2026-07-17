"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  Building2,
  CornerDownLeft,
  Layers,
  Loader2,
  Network,
  Search,
  ShieldAlert,
  StickyNote,
} from "lucide-react";
import { searchAction } from "@/app/actions/search";
import type { SearchResult } from "@/lib/queries";
import { cn } from "@/lib/utils";
import { useLanguage, type TranslationKey } from "@/components/i18n/LanguageProvider";

const kindIcon = {
  company: Building2,
  theme: Layers,
  note: StickyNote,
  source: BookOpen,
  risk: ShieldAlert,
  graph: Network,
};

const kindLabelKey: Record<SearchResult["kind"], TranslationKey> = {
  company: "company",
  theme: "theme",
  note: "note",
  source: "sources",
  risk: "risks",
  graph: "graph",
};

export function GlobalSearch({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const { locale, t } = useLanguage();
  const copy = {
    fr: {
      instant: "Recherche dans tout ton espace",
      results: "résultats",
      quick: "Accès rapides",
      companies: "Explorer les entreprises",
      sources: "Ouvrir la bibliothèque de sources",
      graph: "Explorer le graphe",
      notes: "Parcourir les notes",
      hint: "Cherche un fournisseur, un concurrent, une thèse, une publication, un risque…",
    },
    en: {
      instant: "Search your entire workspace",
      results: "results",
      quick: "Quick access",
      companies: "Explore companies",
      sources: "Open source library",
      graph: "Explore graph",
      notes: "Browse notes",
      hint: "Search for a supplier, competitor, thesis, publication, or risk…",
    },
    de: {
      instant: "Im gesamten Arbeitsbereich suchen",
      results: "Ergebnisse",
      quick: "Schnellzugriff",
      companies: "Unternehmen erkunden",
      sources: "Quellenbibliothek öffnen",
      graph: "Graph erkunden",
      notes: "Notizen durchsuchen",
      hint: "Suche Lieferanten, Wettbewerber, Thesen, Publikationen oder Risiken…",
    },
  }[locale];
  const [query, setQuery] = React.useState("");
  const [results, setResults] = React.useState<SearchResult[]>([]);
  const [active, setActive] = React.useState(0);
  const [loading, setLoading] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const requestId = React.useRef(0);

  React.useEffect(() => {
    if (!open) return;
    requestId.current += 1;
    setQuery("");
    setResults([]);
    setActive(0);
    setLoading(false);
    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 20);
    return () => window.clearTimeout(focusTimer);
  }, [open]);

  React.useEffect(() => {
    if (!open) return;
    const normalized = query.trim();
    if (!normalized) {
      requestId.current += 1;
      setResults([]);
      setLoading(false);
      return;
    }

    const currentRequest = ++requestId.current;
    const handle = window.setTimeout(async () => {
      setLoading(true);
      try {
        const nextResults = await searchAction(normalized);
        if (currentRequest !== requestId.current) return;
        setResults(nextResults);
        setActive(0);
      } finally {
        if (currentRequest === requestId.current) setLoading(false);
      }
    }, 140);
    return () => window.clearTimeout(handle);
  }, [query, open]);

  const go = React.useCallback(
    (result: SearchResult) => {
      onClose();
      router.push(result.href);
    },
    [onClose, router]
  );

  const goHref = React.useCallback(
    (href: string) => {
      onClose();
      router.push(href);
    },
    [onClose, router]
  );

  React.useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowDown") {
        event.preventDefault();
        setActive((current) => Math.min(current + 1, results.length - 1));
      }
      if (event.key === "ArrowUp") {
        event.preventDefault();
        setActive((current) => Math.max(current - 1, 0));
      }
      if (event.key === "Enter" && results[active]) {
        event.preventDefault();
        go(results[active]);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, results, active, onClose, go]);

  if (!open) return null;

  const quickLinks = [
    { href: "/companies", label: copy.companies, icon: Building2 },
    { href: "/sources", label: copy.sources, icon: BookOpen },
    { href: "/graph", label: copy.graph, icon: Network },
    { href: "/notes", label: copy.notes, icon: StickyNote },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/65 p-3 pt-[8vh] backdrop-blur-sm sm:p-4 sm:pt-[11vh]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t("globalSearch")}
        className="w-full max-w-2xl overflow-hidden rounded-xl border border-border-strong bg-surface shadow-2xl shadow-black/30"
      >
        <div className="flex items-center gap-3 border-b border-border px-4">
          {loading ? (
            <Loader2 size={18} className="animate-spin text-accent" aria-hidden="true" />
          ) : (
            <Search size={18} className="text-text-faint" aria-hidden="true" />
          )}
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={copy.hint}
            className="h-14 w-full bg-transparent text-[15px] text-text placeholder:text-text-faint focus:outline-none"
            aria-label={t("searchLabel")}
            aria-controls="global-search-results"
            aria-activedescendant={results[active] ? `search-result-${active}` : undefined}
          />
          <kbd className="hidden rounded border border-border bg-bg px-1.5 py-0.5 text-[10px] text-text-faint sm:block">
            {t("escape")}
          </kbd>
        </div>

        <div id="global-search-results" className="max-h-[65vh] overflow-y-auto p-2">
          {query.trim().length === 0 ? (
            <div className="p-2">
              <div className="rounded-lg border border-accent/20 bg-accent-soft/40 px-4 py-3">
                <p className="text-sm font-medium text-text">{copy.instant}</p>
                <p className="mt-1 text-xs leading-relaxed text-text-muted">{copy.hint}</p>
              </div>
              <p className="mb-2 mt-5 px-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-text-faint">
                {copy.quick}
              </p>
              <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                {quickLinks.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.href}
                      type="button"
                      onClick={() => goHref(item.href)}
                      className="group flex items-center gap-3 rounded-lg border border-transparent px-3 py-3 text-left text-sm text-text-muted transition-colors hover:border-border hover:bg-surface-2 hover:text-text"
                    >
                      <span className="grid h-8 w-8 place-items-center rounded-md border border-border bg-bg text-text-faint group-hover:text-accent">
                        <Icon size={15} aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1 truncate">{item.label}</span>
                      <ArrowRight size={14} className="text-text-faint" aria-hidden="true" />
                    </button>
                  );
                })}
              </div>
            </div>
          ) : !loading && results.length === 0 ? (
            <p className="px-3 py-10 text-center text-sm text-text-faint">{t("noResults")}</p>
          ) : (
            <>
              <div className="flex items-center justify-between px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-text-faint">
                <span>{copy.instant}</span>
                <span className="normal-case tracking-normal">
                  {results.length} {copy.results}
                </span>
              </div>
              {results.map((result, index) => {
                const Icon = kindIcon[result.kind];
                return (
                  <button
                    id={`search-result-${index}`}
                    key={`${result.kind}-${result.id}`}
                    type="button"
                    onMouseEnter={() => setActive(index)}
                    onClick={() => go(result)}
                    className={cn(
                      "flex w-full items-start gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors",
                      index === active
                        ? "border-accent/30 bg-accent-soft/60"
                        : "border-transparent hover:bg-surface-2/70"
                    )}
                  >
                    <span className="mt-0.5 grid h-8 w-8 flex-shrink-0 place-items-center rounded-md border border-border bg-bg text-text-faint">
                      <Icon size={15} aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-text">
                        {result.title}
                      </span>
                      {result.subtitle && (
                        <span className="mt-0.5 line-clamp-2 block text-xs leading-relaxed text-text-muted">
                          {result.subtitle}
                        </span>
                      )}
                    </span>
                    <span className="mt-1 flex-shrink-0 rounded border border-border bg-bg px-1.5 py-0.5 text-[9px] uppercase tracking-wide text-text-faint">
                      {t(kindLabelKey[result.kind])}
                    </span>
                    {index === active && (
                      <CornerDownLeft
                        size={13}
                        className="mt-1 flex-shrink-0 text-accent"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
