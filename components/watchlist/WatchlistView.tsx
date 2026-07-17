"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";
import type { WatchlistItem } from "@prisma/client";
import { deleteWatchlistItem } from "@/app/actions/watchlist";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { useToast } from "@/components/ui/Toast";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { EntityMark } from "@/components/shared/EntityMark";
import { EmptyState } from "@/components/shared/EmptyState";
import { useQuotes } from "@/components/shared/useQuotes";
import { changeClass } from "@/components/portfolio/PortfolioView";
import type { CompanyOption } from "@/components/portfolio/PositionForm";
import { WatchlistForm } from "./WatchlistForm";
import { formatMoney, formatPercent } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { formatRelativeDate } from "@/components/i18n/LocalizedText";

export type WatchlistRow = WatchlistItem & {
  company: { id: string; name: string } | null;
};

function TargetRange({
  price,
  target,
  added,
  currency,
  upside,
  priceLabel,
  targetLabel,
  addedLabel,
}: {
  price: number | null;
  target: number | null;
  added: number | null;
  currency: string | null;
  upside: number | null;
  priceLabel: string;
  targetLabel: string;
  addedLabel: string;
}) {
  if (price === null || target === null) {
    return (
      <div className="text-right tabular-nums text-text-muted">
        {target === null ? "—" : formatMoney(target, currency)}
      </div>
    );
  }

  const referenceValues = [price, target, added].filter(
    (value): value is number => value !== null && Number.isFinite(value)
  );
  const rawMin = Math.min(...referenceValues);
  const rawMax = Math.max(...referenceValues);
  const rawSpan = rawMax - rawMin || Math.abs(rawMax) * 0.1 || 1;
  const rangeMin = rawMin - rawSpan * 0.12;
  const rangeMax = rawMax + rawSpan * 0.12;
  const positionOf = (value: number) =>
    Math.max(0, Math.min(100, ((value - rangeMin) / (rangeMax - rangeMin)) * 100));
  const targetMarker = upside !== null && upside < 0 ? "bg-negative" : "bg-positive";

  return (
    <div
      className="min-w-0"
      aria-label={`${priceLabel}: ${formatMoney(price, currency)}. ${targetLabel}: ${formatMoney(target, currency)}.`}
    >
      <div className="flex items-baseline justify-between gap-3 tabular-nums">
        <span className="font-medium text-text">{formatMoney(price, currency)}</span>
        <span className={cn("text-xs font-medium", changeClass(upside))}>
          {formatMoney(target, currency)} · {formatPercent(upside)}
        </span>
      </div>
      <div className="relative mt-2 h-1.5 rounded-full bg-surface-2" aria-hidden="true">
        {added !== null && (
          <span
            className="absolute top-1/2 h-2.5 w-px -translate-x-1/2 -translate-y-1/2 bg-border-strong"
            style={{ left: `${positionOf(added)}%` }}
            title={addedLabel}
          />
        )}
        <span
          className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface bg-accent shadow-sm"
          style={{ left: `${positionOf(price)}%` }}
        />
        <span
          className={cn(
            "absolute top-1/2 h-3.5 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full",
            targetMarker
          )}
          style={{ left: `${positionOf(target)}%` }}
        />
      </div>
      <div className="mt-1.5 flex items-center justify-between text-[10px] text-text-faint">
        <span>{priceLabel}</span>
        <span>{targetLabel}</span>
      </div>
    </div>
  );
}

export function WatchlistView({
  items,
  companies,
}: {
  items: WatchlistRow[];
  companies: CompanyOption[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const { locale } = useLanguage();
  const copy = {
    fr: {
      updating: "Mise à jour des cours…",
      updated: "Cours mis à jour",
      refresh: "Actualiser",
      add: "Ajouter une valeur",
      emptyTitle: "Aucune valeur suivie",
      emptyDescription:
        "Ajoute les valeurs que tu veux garder à l'œil : cours en direct, variation depuis l'ajout et distance à ton objectif.",
      security: "Valeur",
      price: "Cours",
      day: "Jour",
      sinceAdd: "Depuis l'ajout",
      target: "Objectif",
      potential: "Potentiel",
      note: "Note",
      edit: "Modifier",
      remove: "Retirer",
      follow: "Suivre une valeur",
      editWatch: "Modifier le suivi",
      stopFollowing: "Ne plus suivre « {name} » ?",
      removeDescription:
        "La valeur sera retirée de la liste de suivi. La fiche entreprise n'est pas modifiée.",
      removeConfirm: "Retirer",
      removed: "Valeur retirée du suivi.",
    },
    en: {
      updating: "Updating prices…",
      updated: "Prices updated",
      refresh: "Refresh",
      add: "Add security",
      emptyTitle: "No securities followed",
      emptyDescription:
        "Add securities to monitor live prices, change since adding, and distance to your target.",
      security: "Security",
      price: "Price",
      day: "Day",
      sinceAdd: "Since added",
      target: "Target",
      potential: "Potential",
      note: "Note",
      edit: "Edit",
      remove: "Remove",
      follow: "Follow a security",
      editWatch: "Edit watchlist item",
      stopFollowing: "Stop following “{name}”?",
      removeDescription:
        "The security will be removed from the watchlist. The company record will not change.",
      removeConfirm: "Remove",
      removed: "Security removed from watchlist.",
    },
    de: {
      updating: "Kurse werden aktualisiert…",
      updated: "Kurse aktualisiert",
      refresh: "Aktualisieren",
      add: "Wert hinzufügen",
      emptyTitle: "Keine beobachteten Werte",
      emptyDescription:
        "Füge Werte hinzu, um Kurse, Veränderungen seit dem Hinzufügen und den Abstand zum Kursziel zu verfolgen.",
      security: "Wert",
      price: "Kurs",
      day: "Tag",
      sinceAdd: "Seit Hinzufügen",
      target: "Ziel",
      potential: "Potenzial",
      note: "Notiz",
      edit: "Bearbeiten",
      remove: "Entfernen",
      follow: "Wert beobachten",
      editWatch: "Beobachtung bearbeiten",
      stopFollowing: "„{name}“ nicht mehr beobachten?",
      removeDescription:
        "Der Wert wird von der Beobachtungsliste entfernt. Der Unternehmenseintrag bleibt unverändert.",
      removeConfirm: "Entfernen",
      removed: "Wert von der Beobachtungsliste entfernt.",
    },
  }[locale];
  const symbols = React.useMemo(() => items.map((i) => i.symbol), [items]);
  const { quotes, loading, updatedAt, refresh } = useQuotes(symbols);

  const [addOpen, setAddOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<WatchlistRow | null>(null);
  const [deleting, setDeleting] = React.useState<WatchlistRow | null>(null);

  return (
    <div className="space-y-5">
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

      {items.length === 0 ? (
        <EmptyState
          icon={Eye}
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
            {items.map((item) => {
              const quote = quotes[item.symbol] ?? null;
              const price = quote?.price ?? null;
              const currency = quote?.currency ?? item.currency ?? null;
              const sinceAdd =
                price !== null && item.addedPrice
                  ? ((price - item.addedPrice) / item.addedPrice) * 100
                  : null;
              const upside =
                price !== null && item.targetPrice
                  ? ((item.targetPrice - price) / price) * 100
                  : null;

              return (
                <Card key={item.id} className="p-4">
                  <div className="flex items-start gap-3">
                    <EntityMark name={item.name} ticker={item.symbol} />
                    <div className="min-w-0 flex-1">
                      {item.company ? (
                        <Link
                          href={`/companies/${item.company.id}`}
                          className="block truncate font-semibold text-text hover:text-accent"
                        >
                          {item.name}
                        </Link>
                      ) : (
                        <span className="block truncate font-semibold text-text">{item.name}</span>
                      )}
                      <span className="mt-0.5 block text-xs font-medium uppercase tracking-wide text-text-faint">
                        {item.symbol}
                      </span>
                    </div>
                    <div className="flex-shrink-0 text-right">
                      <div className="font-semibold tabular-nums text-text">
                        {formatMoney(price, currency)}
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

                  <dl className="mt-4 grid grid-cols-2 gap-4 border-t border-border pt-4">
                    <div>
                      <dt className="text-xs text-text-faint">{copy.sinceAdd}</dt>
                      <dd className={cn("mt-1 font-semibold tabular-nums", changeClass(sinceAdd))}>
                        {formatPercent(sinceAdd)}
                      </dd>
                    </div>
                    <div className="text-right">
                      <dt className="text-xs text-text-faint">{copy.potential}</dt>
                      <dd className={cn("mt-1 font-semibold tabular-nums", changeClass(upside))}>
                        {formatPercent(upside)}
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-4 rounded-lg border border-border bg-surface-2/35 px-3 py-3">
                    <TargetRange
                      price={price}
                      target={item.targetPrice}
                      added={item.addedPrice}
                      currency={currency}
                      upside={upside}
                      priceLabel={copy.price}
                      targetLabel={copy.target}
                      addedLabel={copy.sinceAdd}
                    />
                  </div>

                  {item.note && (
                    <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-text-muted">
                      {item.note}
                    </p>
                  )}

                  <div className="mt-4 flex justify-end gap-1 border-t border-border pt-3">
                    <Button size="sm" variant="ghost" onClick={() => setEditing(item)}>
                      <Pencil size={14} /> {copy.edit}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-negative hover:bg-negative-soft hover:text-negative"
                      onClick={() => setDeleting(item)}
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
                  <th className="w-[14%] px-4 py-3 text-right font-medium">{copy.price}</th>
                  <th className="w-[13%] px-4 py-3 text-right font-medium">{copy.sinceAdd}</th>
                  <th className="w-[27%] px-4 py-3 font-medium">
                    {copy.price} / {copy.target}
                  </th>
                  <th className="w-[17%] px-4 py-3 font-medium">{copy.note}</th>
                  <th className="w-[4%] px-3 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {items.map((item) => {
                  const quote = quotes[item.symbol] ?? null;
                  const price = quote?.price ?? null;
                  const currency = quote?.currency ?? item.currency ?? null;
                  const sinceAdd =
                    price !== null && item.addedPrice
                      ? ((price - item.addedPrice) / item.addedPrice) * 100
                      : null;
                  const upside =
                    price !== null && item.targetPrice
                      ? ((item.targetPrice - price) / price) * 100
                      : null;

                  return (
                    <tr
                      key={item.id}
                      className="group transition-colors hover:bg-surface-2/70 focus-within:bg-surface-2/70"
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex min-w-0 items-center gap-3">
                          <EntityMark name={item.name} ticker={item.symbol} size="sm" />
                          <div className="min-w-0">
                            {item.company ? (
                              <Link
                                href={`/companies/${item.company.id}`}
                                className="block truncate font-semibold text-text hover:text-accent"
                              >
                                {item.name}
                              </Link>
                            ) : (
                              <span className="block truncate font-semibold text-text">
                                {item.name}
                              </span>
                            )}
                            <span className="mt-0.5 block text-xs font-medium uppercase tracking-wide text-text-faint">
                              {item.symbol}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right tabular-nums">
                        <div className="font-medium text-text">{formatMoney(price, currency)}</div>
                        <div className={cn("mt-0.5 text-xs", changeClass(quote?.changePercent))}>
                          {formatPercent(quote?.changePercent)}
                        </div>
                      </td>
                      <td
                        className={cn(
                          "px-4 py-3.5 text-right font-semibold tabular-nums",
                          changeClass(sinceAdd)
                        )}
                      >
                        {formatPercent(sinceAdd)}
                      </td>
                      <td className="px-4 py-3.5">
                        <TargetRange
                          price={price}
                          target={item.targetPrice}
                          added={item.addedPrice}
                          currency={currency}
                          upside={upside}
                          priceLabel={copy.price}
                          targetLabel={copy.target}
                          addedLabel={copy.sinceAdd}
                        />
                      </td>
                      <td
                        className="truncate px-4 py-3.5 text-text-muted"
                        title={item.note ?? undefined}
                      >
                        {item.note ?? "—"}
                      </td>
                      <td className="px-3 py-3.5">
                        <div className="flex justify-end gap-1 opacity-40 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
                          <button
                            className="rounded p-1.5 text-text-faint hover:bg-border/60 hover:text-text"
                            onClick={() => setEditing(item)}
                            aria-label={`${copy.edit} ${item.name}`}
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            className="rounded p-1.5 text-text-faint hover:bg-negative-soft hover:text-negative"
                            onClick={() => setDeleting(item)}
                            aria-label={`${copy.remove} ${item.name}`}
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

      <Dialog
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title={copy.follow}
        className="max-w-2xl"
      >
        <WatchlistForm companies={companies} onDone={() => setAddOpen(false)} />
      </Dialog>

      <Dialog
        open={!!editing}
        onClose={() => setEditing(null)}
        title={copy.editWatch}
        className="max-w-2xl"
      >
        {editing && (
          <WatchlistForm item={editing} companies={companies} onDone={() => setEditing(null)} />
        )}
      </Dialog>

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title={deleting ? copy.stopFollowing.replace("{name}", deleting.name) : ""}
        description={copy.removeDescription}
        confirmLabel={copy.removeConfirm}
        onConfirm={async () => {
          if (!deleting) return;
          const res = await deleteWatchlistItem(deleting.id);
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
