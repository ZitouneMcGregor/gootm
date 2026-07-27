"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarClock, Eye, Pencil, Plus, RefreshCw, ShieldX, Trash2, Zap } from "lucide-react";
import type { WatchlistItem } from "@prisma/client";
import { deleteWatchlistItem } from "@/app/actions/watchlist";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { useToast } from "@/components/ui/Toast";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { NetworkMark } from "@/components/shared/NetworkMark";
import { MarketDataStatus } from "@/components/shared/MarketDataStatus";
import { EmptyState } from "@/components/shared/EmptyState";
import { useQuotes } from "@/components/shared/useQuotes";
import { changeClass } from "@/components/portfolio/PortfolioView";
import type { CompanyOption } from "@/components/portfolio/PositionForm";
import { WatchlistForm } from "./WatchlistForm";
import { formatMoney, formatPercent } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/components/i18n/LanguageProvider";

export type WatchlistRow = WatchlistItem & {
  company: { id: string; name: string; website: string | null } | null;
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
  unavailableLabel,
}: {
  price: number | null;
  target: number | null;
  added: number | null;
  currency: string | null;
  upside: number | null;
  priceLabel: string;
  targetLabel: string;
  addedLabel: string;
  unavailableLabel: string;
}) {
  if (price === null || target === null) {
    return (
      <div className="space-y-1 text-right text-xs tabular-nums text-text-muted">
        <div>
          {priceLabel}: {price === null ? unavailableLabel : formatMoney(price, currency)}
        </div>
        <div>
          {targetLabel}: {target === null ? "—" : formatMoney(target, currency)}
        </div>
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
      entryZone: "Zone d’entrée",
      catalyst: "Catalyseur",
      invalidation: "Invalidation",
      review: "Prochaine revue",
      priority: "Priorité",
      edit: "Modifier",
      remove: "Retirer",
      follow: "Suivre une valeur",
      editWatch: "Modifier le suivi",
      stopFollowing: "Ne plus suivre « {name} » ?",
      removeDescription:
        "La valeur sera retirée de la liste de suivi. La fiche entreprise n'est pas modifiée.",
      removeConfirm: "Retirer",
      removed: "Valeur retirée du suivi.",
      unavailable: "Indisponible",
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
      entryZone: "Entry zone",
      catalyst: "Catalyst",
      invalidation: "Invalidation",
      review: "Next review",
      priority: "Priority",
      edit: "Edit",
      remove: "Remove",
      follow: "Follow a security",
      editWatch: "Edit watchlist item",
      stopFollowing: "Stop following “{name}”?",
      removeDescription:
        "The security will be removed from the watchlist. The company record will not change.",
      removeConfirm: "Remove",
      removed: "Security removed from watchlist.",
      unavailable: "Unavailable",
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
      entryZone: "Einstiegszone",
      catalyst: "Katalysator",
      invalidation: "Widerlegung",
      review: "Nächste Prüfung",
      priority: "Priorität",
      edit: "Bearbeiten",
      remove: "Entfernen",
      follow: "Wert beobachten",
      editWatch: "Beobachtung bearbeiten",
      stopFollowing: "„{name}“ nicht mehr beobachten?",
      removeDescription:
        "Der Wert wird von der Beobachtungsliste entfernt. Der Unternehmenseintrag bleibt unverändert.",
      removeConfirm: "Entfernen",
      removed: "Wert von der Beobachtungsliste entfernt.",
      unavailable: "Nicht verfügbar",
    },
  }[locale];
  const numberLocale = locale === "fr" ? "fr-FR" : locale === "de" ? "de-DE" : "en-GB";
  const formatReviewDate = (value: Date) =>
    new Intl.DateTimeFormat(numberLocale, {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(new Date(value));
  const isReviewOverdue = (value: Date) => {
    const reviewDay = new Date(value);
    reviewDay.setHours(0, 0, 0, 0);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return reviewDay.getTime() < today.getTime();
  };
  const symbols = React.useMemo(() => items.map((i) => i.symbol), [items]);
  const { quotes, loading, updatedAt, error, refresh } = useQuotes(symbols);

  const [addOpen, setAddOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<WatchlistRow | null>(null);
  const [deleting, setDeleting] = React.useState<WatchlistRow | null>(null);

  return (
    <div className="space-y-5">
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
              const entryZone =
                item.entryPriceLow !== null || item.entryPriceHigh !== null
                  ? `${formatMoney(item.entryPriceLow, currency)} – ${formatMoney(
                      item.entryPriceHigh,
                      currency
                    )}`
                  : null;

              return (
                <Card key={item.id} className="p-4">
                  <div className="flex items-start gap-3">
                    <NetworkMark
                      name={item.name}
                      ticker={item.symbol}
                      url={item.company?.website}
                    />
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
                      {item.priority > 0 && (
                        <span className="mt-1 inline-flex rounded-full border border-accent/25 bg-accent-soft px-2 py-0.5 text-[10px] font-medium text-accent">
                          {copy.priority} {item.priority}
                        </span>
                      )}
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
                      unavailableLabel={copy.unavailable}
                    />
                  </div>

                  {(entryZone || item.reviewAt || item.catalyst || item.invalidation) && (
                    <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
                      {entryZone && (
                        <div className="rounded-lg border border-border bg-surface-2/30 px-3 py-2">
                          <span className="text-text-faint">{copy.entryZone}</span>
                          <p className="mt-0.5 font-medium tabular-nums text-text">{entryZone}</p>
                        </div>
                      )}
                      {item.reviewAt && (
                        <div
                          className={cn(
                            "rounded-lg border px-3 py-2",
                            isReviewOverdue(item.reviewAt)
                              ? "border-negative/30 bg-negative-soft"
                              : "border-border bg-surface-2/30"
                          )}
                        >
                          <span className="flex items-center gap-1 text-text-faint">
                            <CalendarClock size={12} aria-hidden="true" /> {copy.review}
                          </span>
                          <p
                            className={cn(
                              "mt-0.5 font-medium",
                              isReviewOverdue(item.reviewAt) ? "text-negative" : "text-text"
                            )}
                          >
                            {formatReviewDate(item.reviewAt)}
                          </p>
                        </div>
                      )}
                      {item.catalyst && (
                        <div className="rounded-lg border border-border bg-surface-2/30 px-3 py-2 sm:col-span-2">
                          <span className="flex items-center gap-1 font-medium text-text-muted">
                            <Zap size={12} className="text-accent" aria-hidden="true" />{" "}
                            {copy.catalyst}
                          </span>
                          <p className="mt-1 line-clamp-2 leading-relaxed text-text-muted">
                            {item.catalyst}
                          </p>
                        </div>
                      )}
                      {item.invalidation && (
                        <div className="rounded-lg border border-negative/25 bg-negative-soft px-3 py-2 sm:col-span-2">
                          <span className="flex items-center gap-1 font-medium text-negative">
                            <ShieldX size={12} aria-hidden="true" /> {copy.invalidation}
                          </span>
                          <p className="mt-1 line-clamp-2 leading-relaxed text-text-muted">
                            {item.invalidation}
                          </p>
                        </div>
                      )}
                    </div>
                  )}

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
                  <th className="w-[23%] px-5 py-3 font-medium">{copy.security}</th>
                  <th className="w-[14%] px-4 py-3 text-right font-medium">{copy.price}</th>
                  <th className="w-[13%] px-4 py-3 text-right font-medium">{copy.sinceAdd}</th>
                  <th className="w-[24%] px-4 py-3 font-medium">
                    {copy.price} / {copy.target}
                  </th>
                  <th className="w-[22%] px-4 py-3 font-medium">{copy.review}</th>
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
                  const entryZone =
                    item.entryPriceLow !== null && item.entryPriceHigh !== null
                      ? `${formatMoney(item.entryPriceLow, currency)} – ${formatMoney(
                          item.entryPriceHigh,
                          currency
                        )}`
                      : item.entryPriceLow !== null
                        ? `≥ ${formatMoney(item.entryPriceLow, currency)}`
                        : item.entryPriceHigh !== null
                          ? `≤ ${formatMoney(item.entryPriceHigh, currency)}`
                          : null;

                  return (
                    <tr
                      key={item.id}
                      className="group transition-colors hover:bg-surface-2/70 focus-within:bg-surface-2/70"
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex min-w-0 items-center gap-3">
                          <NetworkMark
                            name={item.name}
                            ticker={item.symbol}
                            url={item.company?.website}
                            size="sm"
                          />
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
                            {item.priority > 0 && (
                              <span className="mt-1 inline-flex rounded-full border border-accent/25 bg-accent-soft px-2 py-0.5 text-[10px] font-medium text-accent">
                                {copy.priority} {item.priority}
                              </span>
                            )}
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
                          unavailableLabel={copy.unavailable}
                        />
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="space-y-1.5 text-xs">
                          {item.reviewAt && (
                            <p
                              className={cn(
                                "flex items-center gap-1 font-medium",
                                isReviewOverdue(item.reviewAt) ? "text-negative" : "text-text-muted"
                              )}
                            >
                              <CalendarClock size={12} aria-hidden="true" />
                              {formatReviewDate(item.reviewAt)}
                            </p>
                          )}
                          {entryZone && (
                            <p className="truncate tabular-nums text-text-muted" title={entryZone}>
                              {copy.entryZone}: {entryZone}
                            </p>
                          )}
                          {item.catalyst && (
                            <p className="flex min-w-0 items-center gap-1 text-text-faint">
                              <Zap size={12} className="shrink-0 text-accent" aria-hidden="true" />
                              <span className="truncate" title={item.catalyst}>
                                {item.catalyst}
                              </span>
                            </p>
                          )}
                          {item.invalidation && (
                            <p className="flex min-w-0 items-center gap-1 text-negative">
                              <ShieldX size={12} className="shrink-0" aria-hidden="true" />
                              <span className="truncate" title={item.invalidation}>
                                {item.invalidation}
                              </span>
                            </p>
                          )}
                          {item.note && (
                            <p className="truncate text-text-faint" title={item.note}>
                              {item.note}
                            </p>
                          )}
                          {!item.reviewAt &&
                            !entryZone &&
                            !item.catalyst &&
                            !item.invalidation &&
                            !item.note && <span className="text-text-faint">—</span>}
                        </div>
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
