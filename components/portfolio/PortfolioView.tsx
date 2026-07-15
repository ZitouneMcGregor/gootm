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
import { EmptyState } from "@/components/shared/EmptyState";
import { useQuotes } from "@/components/shared/useQuotes";
import { PositionForm, type CompanyOption } from "./PositionForm";
import { formatMoney, formatPercent, formatQuantity, formatSignedMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { formatRelativeDate } from "@/components/i18n/LocalizedText";

export type PositionRow = PortfolioPosition & {
  company: { id: string; name: string } | null;
};

export function changeClass(v: number | null | undefined): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return "text-text-faint";
  if (v > 0) return "text-positive";
  if (v < 0) return "text-negative";
  return "text-text-muted";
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
      noQuote: "sans cours",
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
      noQuote: "without a quote",
      updating: "Updating prices…",
      updated: "Prices updated",
      refresh: "Refresh",
      add: "Add position",
      emptyTitle: "No positions yet",
      emptyDescription: "Add portfolio positions to track their live value and performance.",
      security: "Security",
      price: "Price",
      day: "Day",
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
      noQuote: "ohne Kurs",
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
  const symbols = React.useMemo(() => positions.map((p) => p.symbol), [positions]);
  const { quotes, fx, loading, updatedAt, refresh } = useQuotes(symbols, { convert: true });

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
    const costEur = rate !== null ? p.quantity * p.buyPrice * rate : null;
    const plPct = price !== null && p.buyPrice ? ((price - p.buyPrice) / p.buyPrice) * 100 : null;
    const dayEur = quote?.change != null && rate !== null ? p.quantity * quote.change * rate : null;
    return { position: p, quote, price, currency, valueEur, costEur, plPct, dayEur };
  });

  const totalValue = rows.reduce((s, r) => s + (r.valueEur ?? 0), 0);
  const totalCost = rows.reduce((s, r) => s + (r.costEur ?? 0), 0);
  const totalDay = rows.reduce((s, r) => s + (r.dayEur ?? 0), 0);
  const totalPl = totalValue - totalCost;
  const missingCount = rows.filter((r) => r.valueEur === null).length;
  const hasData = rows.some((r) => r.valueEur !== null);

  return (
    <div className="space-y-5">
      {/* Synthèse */}
      {positions.length > 0 && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Card className="px-4 py-3">
            <div className="text-xs text-text-faint">{copy.totalValue}</div>
            <div className="mt-1 text-xl font-semibold text-text">
              {hasData ? formatMoney(totalValue, "EUR") : "—"}
            </div>
          </Card>
          <Card className="px-4 py-3">
            <div className="text-xs text-text-faint">{copy.unrealized}</div>
            <div
              className={cn("mt-1 text-xl font-semibold", changeClass(hasData ? totalPl : null))}
            >
              {hasData ? formatSignedMoney(totalPl, "EUR") : "—"}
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
              {hasData ? formatSignedMoney(totalDay, "EUR") : "—"}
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
        <div className="text-xs text-text-faint">
          {loading
            ? copy.updating
            : updatedAt
              ? `${copy.updated} ${formatRelativeDate(updatedAt, locale)} · Yahoo Finance`
              : ""}
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="ghost" onClick={refresh} disabled={loading}>
            <RefreshCw size={14} className={loading ? "animate-spin" : undefined} /> {copy.refresh}
          </Button>
          <Button size="sm" variant="primary" onClick={() => setAddOpen(true)}>
            <Plus size={14} /> {copy.add}
          </Button>
        </div>
      </div>

      {/* Tableau */}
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
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-text-faint">
                  <th className="px-4 py-2.5 font-medium">{copy.security}</th>
                  <th className="px-4 py-2.5 text-right font-medium">{copy.price}</th>
                  <th className="px-4 py-2.5 text-right font-medium">{copy.day}</th>
                  <th className="px-4 py-2.5 text-right font-medium">{copy.quantity}</th>
                  <th className="px-4 py-2.5 text-right font-medium">{copy.averagePrice}</th>
                  <th className="px-4 py-2.5 text-right font-medium">{copy.value}</th>
                  <th className="px-4 py-2.5 text-right font-medium">{copy.gainLoss}</th>
                  <th className="px-4 py-2.5 text-right font-medium">{copy.weight}</th>
                  <th className="px-4 py-2.5" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map(({ position: p, quote, price, currency, valueEur, costEur, plPct }) => {
                  const plEur = valueEur !== null && costEur !== null ? valueEur - costEur : null;
                  const weight =
                    valueEur !== null && totalValue > 0 ? (valueEur / totalValue) * 100 : null;
                  return (
                    <tr key={p.id} className="group transition-colors hover:bg-surface-2">
                      <td className="px-4 py-2.5">
                        {p.company ? (
                          <Link
                            href={`/companies/${p.company.id}`}
                            className="font-medium text-text hover:text-accent"
                          >
                            {p.name}
                          </Link>
                        ) : (
                          <span className="font-medium text-text">{p.name}</span>
                        )}
                        <div className="text-xs text-text-faint">{p.symbol}</div>
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-text">
                        {formatMoney(price, currency)}
                      </td>
                      <td
                        className={cn(
                          "px-4 py-2.5 text-right tabular-nums",
                          changeClass(quote?.changePercent)
                        )}
                      >
                        {formatPercent(quote?.changePercent)}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-text-muted">
                        {formatQuantity(p.quantity)}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-text-muted">
                        {formatMoney(p.buyPrice, currency)}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-text">
                        {formatMoney(valueEur, "EUR")}
                      </td>
                      <td className={cn("px-4 py-2.5 text-right tabular-nums", changeClass(plEur))}>
                        {formatSignedMoney(plEur, "EUR")}
                        {plPct !== null && <div className="text-xs">{formatPercent(plPct)}</div>}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-text-muted">
                        {weight !== null
                          ? `${weight.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} %`
                          : "—"}
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex justify-end gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                          <button
                            className="rounded p-1 text-text-faint hover:bg-border/60 hover:text-text"
                            onClick={() => setEditing(p)}
                            aria-label={`${copy.edit} ${p.name}`}
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            className="rounded p-1 text-text-faint hover:bg-negative-soft hover:text-negative"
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
          </div>
        </Card>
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
