"use client";

import * as React from "react";
import type { Quote } from "@/lib/quotes";

export interface QuoteLoadError {
  kind: "network" | "partial" | "unavailable";
  symbols: string[];
  currencies: string[];
}

interface QuotesApiResponse {
  quotes?: Record<string, Quote | null>;
  fx?: Record<string, number>;
  unavailableSymbols?: string[];
  unavailableCurrencies?: string[];
  status?: "complete" | "partial" | "unavailable";
  fetchedAt?: string;
}

const CLIENT_TIMEOUT_MS = 12_000;

/**
 * Récupère les cours des symboles donnés via /api/quotes et les rafraîchit
 * périodiquement. `convert` ajoute les taux de change vers l'euro. Les derniers
 * cours valides restent affichés si Yahoo ou le réseau deviennent indisponibles.
 */
export function useQuotes(
  symbols: string[],
  { convert = false, refreshMs = 60_000 }: { convert?: boolean; refreshMs?: number } = {}
) {
  const key = React.useMemo(
    () => [...new Set(symbols.map((s) => s.trim()).filter(Boolean))].sort().join(","),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [symbols.join(",")]
  );

  const [quotes, setQuotes] = React.useState<Record<string, Quote | null>>({});
  const [fx, setFx] = React.useState<Record<string, number>>({ EUR: 1 });
  const [loading, setLoading] = React.useState(key.length > 0);
  const [updatedAt, setUpdatedAt] = React.useState<Date | null>(null);
  const [error, setError] = React.useState<QuoteLoadError | null>(null);
  const requestNumber = React.useRef(0);

  const load = React.useCallback(async () => {
    const currentRequest = ++requestNumber.current;
    if (!key) {
      setQuotes({});
      setFx({ EUR: 1 });
      setUpdatedAt(null);
      setError(null);
      setLoading(false);
      return;
    }

    const requestedSymbols = key.split(",");
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), CLIENT_TIMEOUT_MS);
    setLoading(true);

    try {
      const res = await fetch(
        `/api/quotes?symbols=${encodeURIComponent(key)}${convert ? "&convert=EUR" : ""}`,
        { cache: "no-store", signal: controller.signal }
      );
      const json = (await res.json().catch(() => null)) as QuotesApiResponse | null;
      if (!res.ok || !json) throw new Error("market-data-request-failed");
      if (currentRequest !== requestNumber.current) return;

      const incomingQuotes = json.quotes ?? {};
      const freshEntries = Object.entries(incomingQuotes).filter(
        (entry): entry is [string, Quote] => entry[1]?.price != null
      );
      if (freshEntries.length > 0) {
        setQuotes((current) => ({ ...current, ...Object.fromEntries(freshEntries) }));
        const fetchedAt = json.fetchedAt ? new Date(json.fetchedAt) : new Date();
        setUpdatedAt(Number.isNaN(fetchedAt.getTime()) ? new Date() : fetchedAt);
      }
      if (json.fx) {
        setFx((current) => ({ ...current, ...json.fx }));
      }

      const unavailableSymbols = json.unavailableSymbols ?? [];
      const unavailableCurrencies = json.unavailableCurrencies ?? [];
      if (json.status === "unavailable") {
        setError({
          kind: "unavailable",
          symbols: unavailableSymbols.length ? unavailableSymbols : requestedSymbols,
          currencies: unavailableCurrencies,
        });
      } else if (
        json.status === "partial" ||
        unavailableSymbols.length > 0 ||
        unavailableCurrencies.length > 0
      ) {
        setError({
          kind: "partial",
          symbols: unavailableSymbols,
          currencies: unavailableCurrencies,
        });
      } else {
        setError(null);
      }
    } catch {
      if (currentRequest !== requestNumber.current) return;
      setError({ kind: "network", symbols: requestedSymbols, currencies: [] });
    } finally {
      window.clearTimeout(timeout);
      if (currentRequest === requestNumber.current) setLoading(false);
    }
  }, [key, convert]);

  React.useEffect(() => {
    void load();
    if (!refreshMs) {
      return () => {
        requestNumber.current += 1;
      };
    }
    const timer = window.setInterval(() => void load(), refreshMs);
    return () => {
      window.clearInterval(timer);
      requestNumber.current += 1;
    };
  }, [load, refreshMs]);

  const hasCachedData = Object.values(quotes).some((quote) => quote?.price != null);

  return { quotes, fx, loading, updatedAt, error, hasCachedData, refresh: load };
}
