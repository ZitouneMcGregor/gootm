"use client";

import * as React from "react";
import type { Quote } from "@/lib/quotes";

/**
 * Récupère les cours des symboles donnés via /api/quotes et les rafraîchit
 * périodiquement. `convert` ajoute les taux de change vers l'euro.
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

  const load = React.useCallback(async () => {
    if (!key) {
      setQuotes({});
      setLoading(false);
      return;
    }
    try {
      const res = await fetch(
        `/api/quotes?symbols=${encodeURIComponent(key)}${convert ? "&convert=EUR" : ""}`
      );
      if (!res.ok) throw new Error();
      const json = (await res.json()) as {
        quotes: Record<string, Quote | null>;
        fx: Record<string, number>;
      };
      setQuotes(json.quotes ?? {});
      setFx(json.fx ?? { EUR: 1 });
      setUpdatedAt(new Date());
    } catch {
      // On garde les derniers cours connus en cas d'échec réseau.
    } finally {
      setLoading(false);
    }
  }, [key, convert]);

  React.useEffect(() => {
    setLoading(true);
    load();
    if (!refreshMs) return;
    const timer = setInterval(load, refreshMs);
    return () => clearInterval(timer);
  }, [load, refreshMs]);

  return { quotes, fx, loading, updatedAt, refresh: load };
}
