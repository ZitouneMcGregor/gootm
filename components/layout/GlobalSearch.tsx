"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Search, Building2, Layers, StickyNote, CornerDownLeft } from "lucide-react";
import { searchAction } from "@/app/actions/search";
import type { SearchResult } from "@/lib/queries";
import { cn } from "@/lib/utils";
import { useLanguage, type TranslationKey } from "@/components/i18n/LanguageProvider";

const kindIcon = {
  company: Building2,
  theme: Layers,
  note: StickyNote,
};
const kindLabelKey: Record<SearchResult["kind"], TranslationKey> = {
  company: "company",
  theme: "theme",
  note: "note",
};

export function GlobalSearch({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const { t } = useLanguage();
  const [query, setQuery] = React.useState("");
  const [results, setResults] = React.useState<SearchResult[]>([]);
  const [active, setActive] = React.useState(0);
  const [loading, setLoading] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (open) {
      setQuery("");
      setResults([]);
      setActive(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  React.useEffect(() => {
    if (!open) return;
    const handle = setTimeout(async () => {
      if (query.trim().length < 1) {
        setResults([]);
        return;
      }
      setLoading(true);
      try {
        const res = await searchAction(query);
        setResults(res);
        setActive(0);
      } finally {
        setLoading(false);
      }
    }, 180);
    return () => clearTimeout(handle);
  }, [query, open]);

  const go = React.useCallback(
    (r: SearchResult) => {
      onClose();
      router.push(r.href);
    },
    [onClose, router]
  );

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setActive((a) => Math.min(a + 1, results.length - 1));
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setActive((a) => Math.max(a - 1, 0));
      }
      if (e.key === "Enter" && results[active]) {
        e.preventDefault();
        go(results[active]);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, results, active, onClose, go]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 p-4 pt-[12vh]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t("globalSearch")}
        className="w-full max-w-xl overflow-hidden rounded-lg border border-border-strong bg-surface shadow-2xl"
      >
        <div className="flex items-center gap-3 border-b border-border px-4">
          <Search size={17} className="text-text-faint" aria-hidden="true" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("searchPlaceholder")}
            className="h-12 w-full bg-transparent text-sm text-text placeholder:text-text-faint focus:outline-none"
            aria-label={t("searchLabel")}
          />
          <kbd className="hidden rounded border border-border px-1.5 py-0.5 text-[10px] text-text-faint sm:block">
            {t("escape")}
          </kbd>
        </div>

        <div className="max-h-[50vh] overflow-y-auto p-2">
          {query.trim().length === 0 && (
            <p className="px-3 py-6 text-center text-sm text-text-faint">{t("startTyping")}</p>
          )}
          {query.trim().length > 0 && !loading && results.length === 0 && (
            <p className="px-3 py-6 text-center text-sm text-text-faint">{t("noResults")}</p>
          )}
          {results.map((r, i) => {
            const Icon = kindIcon[r.kind];
            return (
              <button
                key={`${r.kind}-${r.id}`}
                onMouseEnter={() => setActive(i)}
                onClick={() => go(r)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-md px-3 py-2 text-left transition-colors",
                  i === active ? "bg-surface-2" : "hover:bg-surface-2/60"
                )}
              >
                <Icon size={16} className="flex-shrink-0 text-text-faint" aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm text-text">{r.title}</span>
                  {r.subtitle && (
                    <span className="block truncate text-xs text-text-faint">{r.subtitle}</span>
                  )}
                </span>
                <span className="text-[10px] uppercase tracking-wide text-text-faint">
                  {t(kindLabelKey[r.kind])}
                </span>
                {i === active && (
                  <CornerDownLeft size={13} className="text-text-faint" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
