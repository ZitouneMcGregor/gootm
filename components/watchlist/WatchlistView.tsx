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
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-text-faint">
                  <th className="px-4 py-2.5 font-medium">{copy.security}</th>
                  <th className="px-4 py-2.5 text-right font-medium">{copy.price}</th>
                  <th className="px-4 py-2.5 text-right font-medium">{copy.day}</th>
                  <th className="px-4 py-2.5 text-right font-medium">{copy.sinceAdd}</th>
                  <th className="px-4 py-2.5 text-right font-medium">{copy.target}</th>
                  <th className="px-4 py-2.5 text-right font-medium">{copy.potential}</th>
                  <th className="px-4 py-2.5 font-medium">{copy.note}</th>
                  <th className="px-4 py-2.5" />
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
                    <tr key={item.id} className="group transition-colors hover:bg-surface-2">
                      <td className="px-4 py-2.5">
                        {item.company ? (
                          <Link
                            href={`/companies/${item.company.id}`}
                            className="font-medium text-text hover:text-accent"
                          >
                            {item.name}
                          </Link>
                        ) : (
                          <span className="font-medium text-text">{item.name}</span>
                        )}
                        <div className="text-xs text-text-faint">{item.symbol}</div>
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
                      <td
                        className={cn("px-4 py-2.5 text-right tabular-nums", changeClass(sinceAdd))}
                      >
                        {formatPercent(sinceAdd)}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-text-muted">
                        {formatMoney(item.targetPrice, currency)}
                      </td>
                      <td
                        className={cn("px-4 py-2.5 text-right tabular-nums", changeClass(upside))}
                      >
                        {formatPercent(upside)}
                      </td>
                      <td
                        className="max-w-52 truncate px-4 py-2.5 text-text-muted"
                        title={item.note ?? undefined}
                      >
                        {item.note ?? "—"}
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex justify-end gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                          <button
                            className="rounded p-1 text-text-faint hover:bg-border/60 hover:text-text"
                            onClick={() => setEditing(item)}
                            aria-label={`${copy.edit} ${item.name}`}
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            className="rounded p-1 text-text-faint hover:bg-negative-soft hover:text-negative"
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
          </div>
        </Card>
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
