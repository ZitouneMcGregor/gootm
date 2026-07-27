"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Briefcase, Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";
import type { PortfolioPosition } from "@prisma/client";
import { deletePosition } from "@/app/actions/portfolio";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { useToast } from "@/components/ui/Toast";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { NetworkMark } from "@/components/shared/NetworkMark";
import { MarketDataStatus } from "@/components/shared/MarketDataStatus";
import { EmptyState } from "@/components/shared/EmptyState";
import { useQuotes } from "@/components/shared/useQuotes";
import { PositionForm, type CompanyOption } from "./PositionForm";
import { formatMoney, formatPercent, formatQuantity, formatSignedMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/components/i18n/LanguageProvider";

export type PositionRow = PortfolioPosition & {
  company: { id: string; name: string; website: string | null } | null;
};

export function changeClass(v: number | null | undefined): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return "text-text-faint";
  if (v > 0) return "text-positive";
  if (v < 0) return "text-negative";
  return "text-text-muted";
}

function AllocationBar({ value }: { value: number }) {
  return (
    <div className="h-1.5 overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
      <div
        className="h-full rounded-full bg-accent/75"
        style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
      />
    </div>
  );
}

export function PortfolioView({
  positions,
  companies,
}: {
  positions: PositionRow[];
  companies: CompanyOption[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const { locale } = useLanguage();
  const copy = {
    fr: {
      totalValue: "Valeur totale",
      unrealized: "Plus/moins-value latente",
      dayChange: "Variation du jour",
      positions: "Lignes",
      noQuote: "ligne(s) non valorisée(s)",
      partial: "Partiel",
      unavailable: "Indisponible",
      updating: "Mise à jour des cours…",
      updated: "Cours mis à jour",
      refresh: "Actualiser",
      add: "Ajouter une position",
      emptyTitle: "Aucune position pour le moment",
      emptyDescription:
        "Ajoute tes lignes de portefeuille pour suivre leur valeur et leur performance en direct.",
      security: "Valeur",
      price: "Cours",
      day: "Jour",
      holding: "Position",
      quantity: "Qté",
      averagePrice: "PRU",
      value: "Valeur (€)",
      gainLoss: "+/- value",
      weight: "Poids",
      edit: "Modifier",
      remove: "Supprimer",
      newPosition: "Nouvelle position",
      editPosition: "Modifier la position",
      removeLine: "Supprimer la ligne « {name} » ?",
      removeDescription:
        "La position sera retirée du portefeuille. La fiche entreprise n'est pas modifiée.",
      removed: "Position supprimée.",
    },
    en: {
      totalValue: "Total value",
      unrealized: "Unrealized gain/loss",
      dayChange: "Today's change",
      positions: "Positions",
      noQuote: "position(s) not valued",
      partial: "Partial",
      unavailable: "Unavailable",
      updating: "Updating prices…",
      updated: "Prices updated",
      refresh: "Refresh",
      add: "Add position",
      emptyTitle: "No positions yet",
      emptyDescription: "Add portfolio positions to track their live value and performance.",
      security: "Security",
      price: "Price",
      day: "Day",
      holding: "Position",
      quantity: "Qty",
      averagePrice: "Avg. price",
      value: "Value (€)",
      gainLoss: "Gain/loss",
      weight: "Weight",
      edit: "Edit",
      remove: "Delete",
      newPosition: "New position",
      editPosition: "Edit position",
      removeLine: "Delete “{name}”?",
      removeDescription:
        "The position will be removed from the portfolio. The company record will not change.",
      removed: "Position deleted.",
    },
    de: {
      totalValue: "Gesamtwert",
      unrealized: "Nicht realisierter Gewinn/Verlust",
      dayChange: "Tagesveränderung",
      positions: "Positionen",
      noQuote: "Position(en) nicht bewertet",
      partial: "Teilweise",
      unavailable: "Nicht verfügbar",
      updating: "Kurse werden aktualisiert…",
      updated: "Kurse aktualisiert",
      refresh: "Aktualisieren",
      add: "Position hinzufügen",
      emptyTitle: "Noch keine Positionen",
      emptyDescription:
        "Füge Portfoliopositionen hinzu, um Wert und Performance live zu verfolgen.",
      security: "Wert",
      price: "Kurs",
      day: "Tag",
      holding: "Position",
      quantity: "Anz.",
      averagePrice: "Einstand",
      value: "Wert (€)",
      gainLoss: "Gewinn/Verlust",
      weight: "Gewicht",
      edit: "Bearbeiten",
      remove: "Löschen",
      newPosition: "Neue Position",
      editPosition: "Position bearbeiten",
      removeLine: "„{name}“ löschen?",
      removeDescription:
        "Die Position wird aus dem Portfolio entfernt. Der Unternehmenseintrag bleibt unverändert.",
      removed: "Position gelöscht.",
    },
  }[locale];
  const numberLocale = locale === "fr" ? "fr-FR" : locale === "de" ? "de-DE" : "en-GB";
  const formatWeight = (value: number | null) =>
    value === null ? "—" : `${value.toLocaleString(numberLocale, { maximumFractionDigits: 1 })} %`;
  const symbols = React.useMemo(() => positions.map((p) => p.symbol), [positions]);
  const { quotes, fx, loading, updatedAt, error, refresh } = useQuotes(symbols, {
    convert: true,
  });

  const [addOpen, setAddOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<PositionRow | null>(null);
  const [deleting, setDeleting] = React.useState<PositionRow | null>(null);

  // Calcul des lignes : valeur / plus-value converties en euros quand le taux est connu.
  const rows = positions.map((p) => {
    const quote = quotes[p.symbol] ?? null;
    const price = quote?.price ?? null;
    const currency = quote?.currency ?? p.currency ?? null;
    const rate = currency ? (fx[currency] ?? null) : null;
    const valueEur = price !== null && rate !== null ? p.quantity * price * rate : null;
    const purchaseRate = p.buyFxRateToEur ?? rate;
    const costEur = purchaseRate !== null ? p.quantity * p.buyPrice * purchaseRate : null;
    const plPct =
      valueEur !== null && costEur !== null && costEur > 0
        ? ((valueEur - costEur) / costEur) * 100
        : null;
    const dayEur = quote?.change != null && rate !== null ? p.quantity * quote.change * rate : null;
    return { position: p, quote, price, currency, valueEur, costEur, plPct, dayEur };
  });

  const calculableRows = rows.filter((row) => row.valueEur !== null && row.costEur !== null);
  const totalValue = calculableRows.reduce((sum, row) => sum + row.valueEur!, 0);
  const totalCost = calculableRows.reduce((sum, row) => sum + row.costEur!, 0);
  const totalDay = calculableRows.reduce((sum, row) => sum + (row.dayEur ?? 0), 0);
  const totalPl = totalValue - totalCost;
  const missingCount = rows.length - calculableRows.length;
  const hasData = calculableRows.length > 0;
  const isPartial = hasData && missingCount > 0;

  return (
    <div className="space-y-5">
      {/* Synthèse */}
      {positions.length > 0 && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Card className="px-4 py-3">
            <div className="flex items-center justify-between gap-2 text-xs text-text-faint">
              <span>{copy.totalValue}</span>
              {isPartial && (
                <span className="rounded border border-border px-1.5 py-0.5 font-medium text-text-muted">
                  {copy.partial}
                </span>
              )}
            </div>
            <div className="mt-1 text-xl font-semibold text-text">
              {hasData ? formatMoney(totalValue, "EUR") : loading ? "…" : copy.unavailable}
            </div>
          </Card>
          <Card className="px-4 py-3">
            <div className="text-xs text-text-faint">{copy.unrealized}</div>
            <div
              className={cn("mt-1 text-xl font-semibold", changeClass(hasData ? totalPl : null))}
            >
              {hasData ? formatSignedMoney(totalPl, "EUR") : loading ? "…" : copy.unavailable}
            </div>
            {hasData && totalCost > 0 && (
              <div className={cn("text-xs", changeClass(totalPl))}>
                {formatPercent((totalPl / totalCost) * 100)}
              </div>
            )}
          </Card>
          <Card className="px-4 py-3">
            <div className="text-xs text-text-faint">{copy.dayChange}</div>
            <div
              className={cn("mt-1 text-xl font-semibold", changeClass(hasData ? totalDay : null))}
            >
              {hasData ? formatSignedMoney(totalDay, "EUR") : loading ? "…" : copy.unavailable}
            </div>
            {hasData && totalValue - totalDay > 0 && (
              <div className={cn("text-xs", changeClass(totalDay))}>
                {formatPercent((totalDay / (totalValue - totalDay)) * 100)}
              </div>
            )}
          </Card>
          <Card className="px-4 py-3">
            <div className="text-xs text-text-faint">{copy.positions}</div>
            <div className="mt-1 text-xl font-semibold text-text">{positions.length}</div>
            {missingCount > 0 && !loading && (
              <div className="text-xs text-text-faint">
                {missingCount} {copy.noQuote}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* Barre d'actions */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <MarketDataStatus loading={loading} error={error} updatedAt={updatedAt} />
        <div className="ml-auto flex items-center gap-2">
          <Button size="sm" variant="ghost" onClick={refresh} disabled={loading}>
            <RefreshCw size={14} className={loading ? "animate-spin" : undefined} /> {copy.refresh}
          </Button>
          <Button size="sm" variant="primary" onClick={() => setAddOpen(true)}>
            <Plus size={14} /> {copy.add}
          </Button>
        </div>
      </div>

      {/* Liste */}
      {positions.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title={copy.emptyTitle}
          description={copy.emptyDescription}
          action={
            <Button variant="primary" onClick={() => setAddOpen(true)}>
              <Plus size={14} /> {copy.add}
            </Button>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 xl:hidden">
            {rows.map(({ position: p, quote, price, currency, valueEur, costEur, plPct }) => {
              const plEur = valueEur !== null && costEur !== null ? valueEur - costEur : null;
              const weight =
                valueEur !== null && totalValue > 0 ? (valueEur / totalValue) * 100 : null;

              return (
                <Card key={p.id} className="p-4">
                  <div className="flex items-start gap-3">
                    <NetworkMark name={p.name} ticker={p.symbol} url={p.company?.website} />
                    <div className="min-w-0 flex-1">
                      {p.company ? (
                        <Link
                          href={`/companies/${p.company.id}`}
                          className="block truncate font-semibold text-text hover:text-accent"
                        >
                          {p.name}
                        </Link>
                      ) : (
                        <span className="block truncate font-semibold text-text">{p.name}</span>
                      )}
                      <span className="mt-0.5 block text-xs font-medium uppercase tracking-wide text-text-faint">
                        {p.symbol}
                      </span>
                    </div>
                    <div className="flex-shrink-0 text-right">
                      <div className="font-semibold tabular-nums text-text">
                        {price !== null
                          ? formatMoney(price, currency)
                          : loading
                            ? "…"
                            : copy.unavailable}
                      </div>
                      <div
                        className={cn(
                          "mt-0.5 text-xs font-medium tabular-nums",
                          changeClass(quote?.changePercent)
                        )}
                      >
                        {formatPercent(quote?.changePercent)}
                      </div>
                    </div>
                  </div>

                  <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-border pt-4">
                    <div>
                      <dt className="text-xs text-text-faint">{copy.holding}</dt>
                      <dd className="mt-1 font-medium tabular-nums text-text">
                        {formatQuantity(p.quantity)}
                      </dd>
                      <dd className="mt-0.5 text-xs tabular-nums text-text-muted">
                        {copy.averagePrice} {formatMoney(p.buyPrice, currency)}
                      </dd>
                    </div>
                    <div className="text-right">
                      <dt className="text-xs text-text-faint">{copy.value}</dt>
                      <dd className="mt-1 font-semibold tabular-nums text-text">
                        {formatMoney(valueEur, "EUR")}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-text-faint">{copy.gainLoss}</dt>
                      <dd className={cn("mt-1 font-semibold tabular-nums", changeClass(plEur))}>
                        {formatSignedMoney(plEur, "EUR")}
                      </dd>
                      {plPct !== null && (
                        <dd className={cn("mt-0.5 text-xs tabular-nums", changeClass(plPct))}>
                          {formatPercent(plPct)}
                        </dd>
                      )}
                    </div>
                    <div className="text-right">
                      <dt className="text-xs text-text-faint">{copy.weight}</dt>
                      <dd className="mt-1 font-medium tabular-nums text-text">
                        {formatWeight(weight)}
                      </dd>
                    </div>
                  </dl>

                  {weight !== null && (
                    <div className="mt-3">
                      <AllocationBar value={weight} />
                    </div>
                  )}

                  <div className="mt-4 flex justify-end gap-1 border-t border-border pt-3">
                    <Button size="sm" variant="ghost" onClick={() => setEditing(p)}>
                      <Pencil size={14} /> {copy.edit}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-negative hover:bg-negative-soft hover:text-negative"
                      onClick={() => setDeleting(p)}
                    >
                      <Trash2 size={14} /> {copy.remove}
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>

          <Card className="hidden xl:block">
            <table className="w-full table-fixed text-sm">
              <thead className="sticky top-0 z-10 bg-surface">
                <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-text-faint">
                  <th className="w-[25%] px-5 py-3 font-medium">{copy.security}</th>
                  <th className="w-[13%] px-4 py-3 text-right font-medium">{copy.price}</th>
                  <th className="w-[15%] px-4 py-3 text-right font-medium">{copy.holding}</th>
                  <th className="w-[14%] px-4 py-3 text-right font-medium">{copy.value}</th>
                  <th className="w-[15%] px-4 py-3 text-right font-medium">{copy.gainLoss}</th>
                  <th className="w-[14%] px-4 py-3 text-right font-medium">{copy.weight}</th>
                  <th className="w-[4%] px-3 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map(({ position: p, quote, price, currency, valueEur, costEur, plPct }) => {
                  const plEur = valueEur !== null && costEur !== null ? valueEur - costEur : null;
                  const weight =
                    valueEur !== null && totalValue > 0 ? (valueEur / totalValue) * 100 : null;

                  return (
                    <tr
                      key={p.id}
                      className="group transition-colors hover:bg-surface-2/70 focus-within:bg-surface-2/70"
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex min-w-0 items-center gap-3">
                          <NetworkMark
                            name={p.name}
                            ticker={p.symbol}
                            url={p.company?.website}
                            size="sm"
                          />
                          <div className="min-w-0">
                            {p.company ? (
                              <Link
                                href={`/companies/${p.company.id}`}
                                className="block truncate font-semibold text-text hover:text-accent"
                              >
                                {p.name}
                              </Link>
                            ) : (
                              <span className="block truncate font-semibold text-text">
                                {p.name}
                              </span>
                            )}
                            <span className="mt-0.5 block text-xs font-medium uppercase tracking-wide text-text-faint">
                              {p.symbol}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right tabular-nums">
                        <div className="font-medium text-text">
                          {price !== null
                            ? formatMoney(price, currency)
                            : loading
                              ? "…"
                              : copy.unavailable}
                        </div>
                        <div className={cn("mt-0.5 text-xs", changeClass(quote?.changePercent))}>
                          {formatPercent(quote?.changePercent)}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right tabular-nums">
                        <div className="font-medium text-text-muted">
                          {formatQuantity(p.quantity)}
                        </div>
                        <div className="mt-0.5 truncate text-xs text-text-faint">
                          {copy.averagePrice} {formatMoney(p.buyPrice, currency)}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right font-semibold tabular-nums text-text">
                        {formatMoney(valueEur, "EUR")}
                      </td>
                      <td className={cn("px-4 py-3.5 text-right tabular-nums", changeClass(plEur))}>
                        <div className="font-semibold">{formatSignedMoney(plEur, "EUR")}</div>
                        {plPct !== null && (
                          <div className="mt-0.5 text-xs">{formatPercent(plPct)}</div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right tabular-nums text-text-muted">
                        <div className="font-medium">{formatWeight(weight)}</div>
                        {weight !== null && (
                          <div className="ml-auto mt-2 w-24">
                            <AllocationBar value={weight} />
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-3.5">
                        <div className="flex justify-end gap-1 opacity-40 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
                          <button
                            className="rounded p-1.5 text-text-faint hover:bg-border/60 hover:text-text"
                            onClick={() => setEditing(p)}
                            aria-label={`${copy.edit} ${p.name}`}
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            className="rounded p-1.5 text-text-faint hover:bg-negative-soft hover:text-negative"
                            onClick={() => setDeleting(p)}
                            aria-label={`${copy.remove} ${p.name}`}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Card>
        </>
      )}

      {/* Dialogs */}
      <Dialog
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title={copy.newPosition}
        className="max-w-2xl"
      >
        <PositionForm companies={companies} onDone={() => setAddOpen(false)} />
      </Dialog>

      <Dialog
        open={!!editing}
        onClose={() => setEditing(null)}
        title={copy.editPosition}
        className="max-w-2xl"
      >
        {editing && (
          <PositionForm position={editing} companies={companies} onDone={() => setEditing(null)} />
        )}
      </Dialog>

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title={deleting ? copy.removeLine.replace("{name}", deleting.name) : ""}
        description={copy.removeDescription}
        onConfirm={async () => {
          if (!deleting) return;
          const res = await deletePosition(deleting.id);
          if (!res.ok) toast(res.error, "error");
          else {
            toast(copy.removed);
            router.refresh();
          }
        }}
      />
    </div>
  );
}
