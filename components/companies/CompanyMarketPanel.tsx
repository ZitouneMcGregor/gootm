"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Briefcase, Eye, EyeOff, Plus } from "lucide-react";
import type { PortfolioPosition, WatchlistItem } from "@prisma/client";
import { followCompany, deleteWatchlistItem } from "@/app/actions/watchlist";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { useToast } from "@/components/ui/Toast";
import { useQuotes } from "@/components/shared/useQuotes";
import { PriceChart } from "@/components/shared/PriceChart";
import { PositionForm } from "@/components/portfolio/PositionForm";
import { changeClass } from "@/components/portfolio/PortfolioView";
import { formatMoney, formatPercent, formatQuantity, formatSignedMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { History, HistoryRange } from "@/lib/quotes";

const RANGES: { value: HistoryRange; label: string }[] = [
  { value: "1mo", label: "1 M" },
  { value: "6mo", label: "6 M" },
  { value: "1y", label: "1 A" },
  { value: "5y", label: "5 A" },
  { value: "max", label: "Max" },
];

export function CompanyMarketPanel({
  companyId,
  companyName,
  symbol,
  positions,
  watchlistItem,
}: {
  companyId: string;
  companyName: string;
  symbol: string;
  positions: PortfolioPosition[];
  watchlistItem: WatchlistItem | null;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const symbols = React.useMemo(() => [symbol], [symbol]);
  const { quotes, loading } = useQuotes(symbols);
  const quote = quotes[symbol] ?? null;

  const [range, setRange] = React.useState<HistoryRange>("1y");
  const [history, setHistory] = React.useState<History | null>(null);
  const [historyLoading, setHistoryLoading] = React.useState(true);
  const [addOpen, setAddOpen] = React.useState(false);
  const [pendingFollow, setPendingFollow] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;
    setHistoryLoading(true);
    fetch(`/api/history?symbol=${encodeURIComponent(symbol)}&range=${range}`)
      .then((res) => res.json())
      .then((json: { history: History | null }) => {
        if (!cancelled) setHistory(json.history);
      })
      .catch(() => {
        if (!cancelled) setHistory(null);
      })
      .finally(() => {
        if (!cancelled) setHistoryLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [symbol, range]);

  // Agrégat des lots détenus sur ce titre
  const totalQty = positions.reduce((s, p) => s + p.quantity, 0);
  const totalCost = positions.reduce((s, p) => s + p.quantity * p.buyPrice, 0);
  const pru = totalQty > 0 ? totalCost / totalQty : null;
  const price = quote?.price ?? null;
  const currency = quote?.currency ?? positions[0]?.currency ?? null;
  const plPct = price !== null && pru ? ((price - pru) / pru) * 100 : null;
  const plAbs = price !== null && totalQty > 0 ? totalQty * price - totalCost : null;

  const marketTime = quote?.marketTime
    ? new Intl.DateTimeFormat("fr-FR", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(quote.marketTime * 1000))
    : null;

  // Position du cours dans la fourchette 52 semaines
  const range52 =
    price !== null &&
    quote?.fiftyTwoWeekLow != null &&
    quote?.fiftyTwoWeekHigh != null &&
    quote.fiftyTwoWeekHigh > quote.fiftyTwoWeekLow
      ? ((price - quote.fiftyTwoWeekLow) / (quote.fiftyTwoWeekHigh - quote.fiftyTwoWeekLow)) * 100
      : null;

  async function handleFollow() {
    setPendingFollow(true);
    const res = watchlistItem
      ? await deleteWatchlistItem(watchlistItem.id)
      : await followCompany(companyId);
    setPendingFollow(false);
    if (!res.ok) toast(res.error, "error");
    else {
      toast(watchlistItem ? "Retirée de la liste de suivi." : "Ajoutée à la liste de suivi.");
      router.refresh();
    }
  }

  return (
    <Card className="p-4">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[260px,1fr]">
        {/* Cours & infos */}
        <div className="space-y-3">
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-semibold tabular-nums tracking-tight text-text">
                {loading && !quote ? "…" : formatMoney(price, currency)}
              </span>
              {quote?.changePercent != null && (
                <span className={cn("text-sm font-medium tabular-nums", changeClass(quote.changePercent))}>
                  {formatPercent(quote.changePercent)}
                </span>
              )}
            </div>
            <div className="mt-1 text-xs text-text-faint">
              {quote?.exchange ?? "—"}
              {marketTime && ` · ${marketTime}`}
              {" · Yahoo Finance"}
            </div>
          </div>

          {range52 !== null && (
            <div>
              <div className="flex justify-between text-[11px] text-text-faint">
                <span>{formatMoney(quote!.fiftyTwoWeekLow, currency)}</span>
                <span>52 sem.</span>
                <span>{formatMoney(quote!.fiftyTwoWeekHigh, currency)}</span>
              </div>
              <div className="relative mt-1 h-1.5 rounded-full bg-surface-2">
                <div
                  className="absolute top-1/2 h-3 w-1 -translate-y-1/2 rounded-full bg-accent"
                  style={{ left: `calc(${Math.max(0, Math.min(100, range52))}% - 2px)` }}
                />
              </div>
            </div>
          )}

          {totalQty > 0 && (
            <div className="rounded-md border border-border bg-surface-2/60 px-3 py-2 text-sm">
              <div className="flex items-center gap-1.5 text-xs text-text-faint">
                <Briefcase size={12} /> En portefeuille
              </div>
              <div className="mt-1 text-text">
                {formatQuantity(totalQty)} titres · PRU {formatMoney(pru, currency)}
              </div>
              <div className={cn("text-sm tabular-nums", changeClass(plAbs))}>
                {formatSignedMoney(plAbs, currency)}
                {plPct !== null && ` (${formatPercent(plPct)})`}
              </div>
              <Link href="/portfolio" className="mt-1 inline-block text-xs text-accent hover:underline">
                Voir le portefeuille
              </Link>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" onClick={() => setAddOpen(true)}>
              <Plus size={14} /> {totalQty > 0 ? "Renforcer" : "Ajouter au portefeuille"}
            </Button>
            <Button size="sm" variant="ghost" onClick={handleFollow} disabled={pendingFollow}>
              {watchlistItem ? (
                <>
                  <EyeOff size={14} /> Ne plus suivre
                </>
              ) : (
                <>
                  <Eye size={14} /> Suivre
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Graphique */}
        <div className="min-w-0">
          <div className="mb-2 flex justify-end gap-1">
            {RANGES.map((r) => (
              <button
                key={r.value}
                onClick={() => setRange(r.value)}
                className={cn(
                  "rounded-md px-2 py-1 text-xs font-medium transition-colors",
                  range === r.value
                    ? "bg-surface-2 text-text"
                    : "text-text-faint hover:bg-surface-2 hover:text-text"
                )}
              >
                {r.label}
              </button>
            ))}
          </div>
          {historyLoading ? (
            <div className="flex h-44 items-center justify-center text-sm text-text-faint">
              Chargement du graphique…
            </div>
          ) : (
            <PriceChart points={history?.points ?? []} currency={history?.currency ?? currency} />
          )}
        </div>
      </div>

      <Dialog
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Ajouter au portefeuille"
        className="max-w-2xl"
      >
        <PositionForm
          defaults={{ symbol, name: companyName, companyId }}
          companies={[{ value: companyId, label: companyName, ticker: symbol }]}
          onDone={() => setAddOpen(false)}
        />
      </Dialog>
    </Card>
  );
}
