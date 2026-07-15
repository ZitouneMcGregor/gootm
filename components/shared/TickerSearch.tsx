"use client";

import * as React from "react";
import { Search, Loader2 } from "lucide-react";
import { inputClasses } from "@/components/ui/Input";
import { cn } from "@/lib/utils";
import type { TickerResult } from "@/lib/quotes";

/**
 * Champ symbole avec autocomplétion Yahoo Finance : on peut chercher par nom
 * (« airbus ») ou taper directement un symbole libre (« AIR.PA »).
 * Le champ lui-même porte la valeur du formulaire (prop `name`).
 */
export function TickerSearch({
  id,
  name = "symbol",
  defaultValue = "",
  placeholder = "AIR.PA, NVDA… ou un nom d'entreprise",
  autoFocus,
  onSelect,
}: {
  id?: string;
  name?: string;
  defaultValue?: string;
  placeholder?: string;
  autoFocus?: boolean;
  onSelect?: (result: TickerResult) => void;
}) {
  const [value, setValue] = React.useState(defaultValue);
  const [results, setResults] = React.useState<TickerResult[]>([]);
  const [open, setOpen] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [highlighted, setHighlighted] = React.useState(0);
  const rootRef = React.useRef<HTMLDivElement>(null);
  const requestRef = React.useRef(0);

  // Recherche debouncée
  React.useEffect(() => {
    const q = value.trim();
    if (q.length < 2) {
      setResults([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const requestId = ++requestRef.current;
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/ticker-search?q=${encodeURIComponent(q)}`);
        const json = (await res.json()) as { results: TickerResult[] };
        if (requestRef.current === requestId) {
          setResults(json.results ?? []);
          setHighlighted(0);
        }
      } catch {
        if (requestRef.current === requestId) setResults([]);
      } finally {
        if (requestRef.current === requestId) setLoading(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [value]);

  // Fermeture au clic extérieur
  React.useEffect(() => {
    function onClick(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  function select(result: TickerResult) {
    setValue(result.symbol);
    setOpen(false);
    onSelect?.(result);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (!open || results.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlighted((h) => Math.min(h + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlighted((h) => Math.max(h - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      select(results[highlighted]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  const showDropdown = open && value.trim().length >= 2 && (results.length > 0 || loading);

  return (
    <div ref={rootRef} className="relative">
      <div className="relative">
        <Search
          size={14}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-faint"
          aria-hidden="true"
        />
        <input
          id={id}
          name={name}
          value={value}
          autoFocus={autoFocus}
          autoComplete="off"
          spellCheck={false}
          placeholder={placeholder}
          className={cn(inputClasses, "pl-8 pr-8 uppercase placeholder:normal-case")}
          onChange={(e) => {
            setValue(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
        />
        {loading && (
          <Loader2
            size={14}
            className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-text-faint"
            aria-hidden="true"
          />
        )}
      </div>

      {showDropdown && (
        <ul
          role="listbox"
          className="absolute z-30 mt-1 max-h-64 w-full overflow-y-auto rounded-md border border-border-strong bg-surface py-1 shadow-xl"
        >
          {results.length === 0 && loading && (
            <li className="px-3 py-2 text-sm text-text-faint">Recherche…</li>
          )}
          {results.map((r, i) => (
            <li key={r.symbol} role="option" aria-selected={i === highlighted}>
              <button
                type="button"
                className={cn(
                  "flex w-full items-center gap-2 px-3 py-2 text-left text-sm transition-colors",
                  i === highlighted ? "bg-surface-2 text-text" : "text-text-muted"
                )}
                onMouseEnter={() => setHighlighted(i)}
                onMouseDown={(e) => {
                  e.preventDefault();
                  select(r);
                }}
              >
                <span className="w-20 flex-shrink-0 font-medium text-text">{r.symbol}</span>
                <span className="min-w-0 flex-1 truncate">{r.name}</span>
                {r.exchange && (
                  <span className="flex-shrink-0 rounded border border-border px-1 py-0.5 text-[10px] text-text-faint">
                    {r.exchange}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
