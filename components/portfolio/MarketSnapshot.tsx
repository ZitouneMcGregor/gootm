"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, BriefcaseBusiness, Eye } from "lucide-react";
import { useQuotes } from "@/components/shared/useQuotes";
import { NetworkMark } from "@/components/shared/NetworkMark";
import { MarketDataStatus } from "@/components/shared/MarketDataStatus";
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
      unavailable: "Indisponible",
      partial: "Partiel",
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
      unavailable: "Unavailable",
      partial: "Partial",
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
      unavailable: "Nicht verfügbar",
      partial: "Teilweise",
    },
  }[locale];
  const symbols = React.useMemo(
    () => [...positions.map((p) => p.symbol), ...watchlist.map((w) => w.symbol)],
    [positions, watchlist]
  );
  const { quotes, fx, loading, updatedAt, error } = useQuotes(symbols, { convert: true });

  const rows = positions.map((p) => {
    const quote = quotes[p.symbol] ?? null;
    const currency = quote?.currency ?? p.currency ?? null;
    const rate = currency ? (fx[currency] ?? null) : null;
    const valueEur = quote?.price != null && rate !== null ? p.quantity * quote.price * rate : null;
    const purchaseRate = p.buyFxRateToEur ?? rate;
    const costEur = purchaseRate !== null ? p.quantity * p.buyPrice * purchaseRate : null;
    const dayEur = quote?.change != null && rate !== null ? p.quantity * quote.change * rate : null;
    return { p, quote, valueEur, costEur, dayEur };
  });
  const calculableRows = rows.filter((row) => row.valueEur !== null && row.costEur !== null);
  const totalValue = calculableRows.reduce((sum, row) => sum + row.valueEur!, 0);
  const totalCost = calculableRows.reduce((sum, row) => sum + row.costEur!, 0);
  const totalDay = calculableRows.reduce((sum, row) => sum + (row.dayEur ?? 0), 0);
  const totalPl = totalValue - totalCost;
  const hasData = calculableRows.length > 0;
  const isPartial = hasData && calculableRows.length < rows.length;
  const topPositions = [...calculableRows]
    .sort((a, b) => (b.valueEur ?? 0) - (a.valueEur ?? 0))
    .slice(0, 2);

  return (
    <div className="space-y-2">
      <MarketDataStatus loading={loading} error={error} updatedAt={updatedAt} className="px-1" />
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
        <Card className="relative overflow-hidden lg:col-span-7">
          <div className="relative flex items-center justify-between border-b border-border px-4 py-3 sm:px-5">
            <div className="flex items-center gap-2.5">
              <span className="grid h-8 w-8 place-items-center rounded-lg border border-accent/25 bg-accent-soft text-accent">
                <BriefcaseBusiness size={16} aria-hidden="true" />
              </span>
              <h2 className="text-sm font-semibold text-text">{copy.portfolio}</h2>
            </div>
            <Link
              href="/portfolio"
              className="group flex items-center gap-1 text-xs font-medium text-accent hover:text-text"
            >
              {copy.viewPortfolio}
              <ArrowRight
                size={12}
                className="transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </div>

          {positions.length === 0 ? (
            <div className="relative px-5 py-6 text-sm text-text-faint">
              {copy.noPosition}{" "}
              <Link href="/portfolio" className="font-medium text-accent hover:underline">
                {copy.addFirst}
              </Link>
            </div>
          ) : (
            <>
              <div className="relative grid gap-3 px-4 py-3.5 sm:grid-cols-[minmax(0,1fr)_auto] sm:px-5">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-xs font-medium text-text-muted">{copy.portfolio}</p>
                    {isPartial && (
                      <span className="rounded border border-border px-1.5 py-0.5 text-[10px] font-medium text-text-muted">
                        {copy.partial}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-2xl font-semibold tabular-nums tracking-tight text-text">
                    {hasData ? formatMoney(totalValue, "EUR") : loading ? "…" : copy.unavailable}
                  </p>
                </div>
                {hasData && (
                  <div className="grid grid-cols-2 gap-2 sm:min-w-60">
                    <div className="rounded-lg border border-border bg-bg/45 px-2.5 py-2">
                      <p className="text-[11px] text-text-faint">{copy.today}</p>
                      <p
                        className={cn(
                          "mt-1 text-sm font-semibold tabular-nums",
                          changeClass(totalDay)
                        )}
                      >
                        {formatSignedMoney(totalDay, "EUR")}
                      </p>
                    </div>
                    <div className="rounded-lg border border-border bg-bg/45 px-2.5 py-2">
                      <p className="text-[11px] text-text-faint">{copy.unrealized}</p>
                      <p
                        className={cn(
                          "mt-1 text-sm font-semibold tabular-nums",
                          changeClass(totalPl)
                        )}
                      >
                        {formatSignedMoney(totalPl, "EUR")}
                      </p>
                    </div>
                  </div>
                )}
              </div>
              <ul className="border-t border-border px-2 py-2">
                {topPositions.map(({ p, quote, valueEur }) => {
                  const weight =
                    valueEur !== null && totalValue > 0
                      ? Math.max(3, (valueEur / totalValue) * 100)
                      : 0;
                  return (
                    <li
                      key={p.id}
                      className="group relative flex items-center gap-3 overflow-hidden rounded-lg px-3 py-2 text-sm transition-colors hover:bg-surface-2"
                    >
                      <span
                        className="absolute inset-y-1 left-0 w-0.5 rounded-full bg-accent/55"
                        aria-hidden="true"
                      />
                      <NetworkMark
                        name={p.name}
                        ticker={p.symbol}
                        url={p.company?.website}
                        size="sm"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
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
                          <span className="text-xs text-text-faint">{p.symbol}</span>
                        </div>
                        <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-bg">
                          <div
                            className="h-full rounded-full bg-accent/55"
                            style={{ width: `${Math.min(weight, 100)}%` }}
                          />
                        </div>
                      </div>
                      <span className="hidden tabular-nums text-text-muted sm:block">
                        {formatMoney(valueEur, "EUR")}
                      </span>
                      <span
                        className={cn(
                          "w-16 text-right font-medium tabular-nums",
                          changeClass(quote?.changePercent)
                        )}
                      >
                        {formatPercent(quote?.changePercent)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </Card>

        <Card className="overflow-hidden lg:col-span-5">
          <div className="flex items-center justify-between border-b border-border px-4 py-3 sm:px-5">
            <div className="flex items-center gap-2.5">
              <span className="grid h-8 w-8 place-items-center rounded-lg border border-border-strong bg-surface-2 text-text-muted">
                <Eye size={16} aria-hidden="true" />
              </span>
              <h2 className="text-sm font-semibold text-text">{copy.watchlist}</h2>
            </div>
            <Link
              href="/watchlist"
              className="group flex items-center gap-1 text-xs font-medium text-accent hover:text-text"
            >
              {copy.fullList}
              <ArrowRight
                size={12}
                className="transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </div>
          {watchlist.length === 0 ? (
            <div className="px-5 py-6 text-sm text-text-faint">
              {copy.noWatch}{" "}
              <Link href="/watchlist" className="font-medium text-accent hover:underline">
                {copy.addWatch}
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-border px-2 py-2">
              {watchlist.slice(0, 3).map((item) => {
                const quote = quotes[item.symbol] ?? null;
                const currency = quote?.currency ?? item.currency ?? null;
                return (
                  <li
                    key={item.id}
                    className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors hover:bg-surface-2"
                  >
                    <NetworkMark
                      name={item.name}
                      ticker={item.symbol}
                      url={item.company?.website}
                      size="sm"
                    />
                    <div className="min-w-0 flex-1">
                      {item.company ? (
                        <Link
                          href={`/companies/${item.company.id}`}
                          className="block truncate font-medium text-text hover:text-accent"
                        >
                          {item.name}
                        </Link>
                      ) : (
                        <span className="block truncate font-medium text-text">{item.name}</span>
                      )}
                      <span className="text-xs text-text-faint">{item.symbol}</span>
                    </div>
                    <span className="text-right">
                      <span className="block font-medium tabular-nums text-text">
                        {quote?.price != null
                          ? formatMoney(quote.price, currency)
                          : loading
                            ? "…"
                            : copy.unavailable}
                      </span>
                      <span
                        className={cn(
                          "mt-0.5 block text-xs font-medium tabular-nums",
                          changeClass(quote?.changePercent)
                        )}
                      >
                        {formatPercent(quote?.changePercent)}
                      </span>
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
