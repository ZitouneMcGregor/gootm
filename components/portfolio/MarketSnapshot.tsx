"use client";

import * as React from "react";
import Link from "next/link";
import { useQuotes } from "@/components/shared/useQuotes";
import { Card } from "@/components/ui/Card";
import { changeClass, type PositionRow } from "@/components/portfolio/PortfolioView";
import type { WatchlistRow } from "@/components/watchlist/WatchlistView";
import { formatMoney, formatPercent, formatSignedMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/components/i18n/LanguageProvider";

/** Encart compact « Portefeuille + Liste de suivi » pour la vue d'ensemble. */
export function MarketSnapshot({
  positions,
  watchlist,
}: {
  positions: PositionRow[];
  watchlist: WatchlistRow[];
}) {
  const { locale } = useLanguage();
  const copy = {
    fr: {
      portfolio: "Portefeuille",
      viewPortfolio: "Voir le portefeuille",
      noPosition: "Aucune position.",
      addFirst: "Ajoute ta première ligne.",
      today: "auj.",
      unrealized: "latent",
      watchlist: "Liste de suivi",
      fullList: "Toute la liste",
      noWatch: "Aucune valeur suivie.",
      addWatch: "Ajoute une valeur à suivre.",
    },
    en: {
      portfolio: "Portfolio",
      viewPortfolio: "View portfolio",
      noPosition: "No positions.",
      addFirst: "Add your first position.",
      today: "today",
      unrealized: "unrealized",
      watchlist: "Watchlist",
      fullList: "View all",
      noWatch: "No securities followed.",
      addWatch: "Add a security to follow.",
    },
    de: {
      portfolio: "Portfolio",
      viewPortfolio: "Portfolio öffnen",
      noPosition: "Keine Positionen.",
      addFirst: "Füge deine erste Position hinzu.",
      today: "heute",
      unrealized: "nicht realisiert",
      watchlist: "Beobachtungsliste",
      fullList: "Alle anzeigen",
      noWatch: "Keine beobachteten Werte.",
      addWatch: "Füge einen Wert zur Beobachtung hinzu.",
    },
  }[locale];
  const symbols = React.useMemo(
    () => [...positions.map((p) => p.symbol), ...watchlist.map((w) => w.symbol)],
    [positions, watchlist]
  );
  const { quotes, fx } = useQuotes(symbols, { convert: true });

  const rows = positions.map((p) => {
    const quote = quotes[p.symbol] ?? null;
    const currency = quote?.currency ?? p.currency ?? null;
    const rate = currency ? (fx[currency] ?? null) : null;
    const valueEur = quote?.price != null && rate !== null ? p.quantity * quote.price * rate : null;
    const costEur = rate !== null ? p.quantity * p.buyPrice * rate : null;
    const dayEur = quote?.change != null && rate !== null ? p.quantity * quote.change * rate : null;
    return { p, quote, valueEur, costEur, dayEur };
  });
  const totalValue = rows.reduce((s, r) => s + (r.valueEur ?? 0), 0);
  const totalCost = rows.reduce((s, r) => s + (r.costEur ?? 0), 0);
  const totalDay = rows.reduce((s, r) => s + (r.dayEur ?? 0), 0);
  const totalPl = totalValue - totalCost;
  const hasData = rows.some((r) => r.valueEur !== null);
  const topPositions = [...rows]
    .filter((r) => r.valueEur !== null)
    .sort((a, b) => (b.valueEur ?? 0) - (a.valueEur ?? 0))
    .slice(0, 3);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* Portefeuille */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-text-muted">{copy.portfolio}</h2>
          <Link href="/portfolio" className="text-xs text-accent hover:underline">
            {copy.viewPortfolio}
          </Link>
        </div>
        <Card>
          {positions.length === 0 ? (
            <div className="px-4 py-6 text-sm text-text-faint">
              {copy.noPosition}{" "}
              <Link href="/portfolio" className="text-accent hover:underline">
                {copy.addFirst}
              </Link>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 border-b border-border px-4 py-3">
                <span className="text-xl font-semibold tabular-nums text-text">
                  {hasData ? formatMoney(totalValue, "EUR") : "…"}
                </span>
                {hasData && (
                  <>
                    <span className={cn("text-sm tabular-nums", changeClass(totalDay))}>
                      {formatSignedMoney(totalDay, "EUR")} {copy.today}
                    </span>
                    <span className={cn("text-sm tabular-nums", changeClass(totalPl))}>
                      {formatSignedMoney(totalPl, "EUR")} {copy.unrealized}
                    </span>
                  </>
                )}
              </div>
              <ul className="divide-y divide-border">
                {topPositions.map(({ p, quote, valueEur }) => (
                  <li key={p.id} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                    <div className="min-w-0 flex-1">
                      {p.company ? (
                        <Link
                          href={`/companies/${p.company.id}`}
                          className="truncate font-medium text-text hover:text-accent"
                        >
                          {p.name}
                        </Link>
                      ) : (
                        <span className="truncate font-medium text-text">{p.name}</span>
                      )}
                      <span className="ml-2 text-xs text-text-faint">{p.symbol}</span>
                    </div>
                    <span className="tabular-nums text-text-muted">
                      {formatMoney(valueEur, "EUR")}
                    </span>
                    <span
                      className={cn(
                        "w-16 text-right tabular-nums",
                        changeClass(quote?.changePercent)
                      )}
                    >
                      {formatPercent(quote?.changePercent)}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Card>
      </section>

      {/* Liste de suivi */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-text-muted">{copy.watchlist}</h2>
          <Link href="/watchlist" className="text-xs text-accent hover:underline">
            {copy.fullList}
          </Link>
        </div>
        <Card>
          {watchlist.length === 0 ? (
            <div className="px-4 py-6 text-sm text-text-faint">
              {copy.noWatch}{" "}
              <Link href="/watchlist" className="text-accent hover:underline">
                {copy.addWatch}
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {watchlist.slice(0, 5).map((item) => {
                const quote = quotes[item.symbol] ?? null;
                const currency = quote?.currency ?? item.currency ?? null;
                return (
                  <li key={item.id} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                    <div className="min-w-0 flex-1">
                      {item.company ? (
                        <Link
                          href={`/companies/${item.company.id}`}
                          className="truncate font-medium text-text hover:text-accent"
                        >
                          {item.name}
                        </Link>
                      ) : (
                        <span className="truncate font-medium text-text">{item.name}</span>
                      )}
                      <span className="ml-2 text-xs text-text-faint">{item.symbol}</span>
                    </div>
                    <span className="tabular-nums text-text-muted">
                      {formatMoney(quote?.price, currency)}
                    </span>
                    <span
                      className={cn(
                        "w-16 text-right tabular-nums",
                        changeClass(quote?.changePercent)
                      )}
                    >
                      {formatPercent(quote?.changePercent)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </section>
    </div>
  );
}
