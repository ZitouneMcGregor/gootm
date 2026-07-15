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
import { cn, relativeDate } from "@/lib/utils";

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
            ? "Mise à jour des cours…"
            : updatedAt
              ? `Cours mis à jour ${relativeDate(updatedAt)} · Yahoo Finance`
              : ""}
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="ghost" onClick={refresh} disabled={loading}>
            <RefreshCw size={14} className={loading ? "animate-spin" : undefined} /> Actualiser
          </Button>
          <Button size="sm" variant="primary" onClick={() => setAddOpen(true)}>
            <Plus size={14} /> Ajouter une valeur
          </Button>
        </div>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={Eye}
          title="Aucune valeur suivie"
          description="Ajoute les valeurs que tu veux garder à l'œil : cours en direct, variation depuis l'ajout et distance à ton objectif."
          action={
            <Button variant="primary" onClick={() => setAddOpen(true)}>
              <Plus size={14} /> Ajouter une valeur
            </Button>
          }
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-text-faint">
                  <th className="px-4 py-2.5 font-medium">Valeur</th>
                  <th className="px-4 py-2.5 text-right font-medium">Cours</th>
                  <th className="px-4 py-2.5 text-right font-medium">Jour</th>
                  <th className="px-4 py-2.5 text-right font-medium">Depuis l&apos;ajout</th>
                  <th className="px-4 py-2.5 text-right font-medium">Objectif</th>
                  <th className="px-4 py-2.5 text-right font-medium">Potentiel</th>
                  <th className="px-4 py-2.5 font-medium">Note</th>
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
                      <td className={cn("px-4 py-2.5 text-right tabular-nums", changeClass(upside))}>
                        {formatPercent(upside)}
                      </td>
                      <td className="max-w-52 truncate px-4 py-2.5 text-text-muted" title={item.note ?? undefined}>
                        {item.note ?? "—"}
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex justify-end gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                          <button
                            className="rounded p-1 text-text-faint hover:bg-border/60 hover:text-text"
                            onClick={() => setEditing(item)}
                            aria-label={`Modifier ${item.name}`}
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            className="rounded p-1 text-text-faint hover:bg-negative-soft hover:text-negative"
                            onClick={() => setDeleting(item)}
                            aria-label={`Retirer ${item.name}`}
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
        title="Suivre une valeur"
        className="max-w-2xl"
      >
        <WatchlistForm companies={companies} onDone={() => setAddOpen(false)} />
      </Dialog>

      <Dialog
        open={!!editing}
        onClose={() => setEditing(null)}
        title="Modifier le suivi"
        className="max-w-2xl"
      >
        {editing && (
          <WatchlistForm item={editing} companies={companies} onDone={() => setEditing(null)} />
        )}
      </Dialog>

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title={deleting ? `Ne plus suivre « ${deleting.name} » ?` : ""}
        description="La valeur sera retirée de la liste de suivi. La fiche entreprise n'est pas modifiée."
        confirmLabel="Retirer"
        onConfirm={async () => {
          if (!deleting) return;
          const res = await deleteWatchlistItem(deleting.id);
          if (!res.ok) toast(res.error, "error");
          else {
            toast("Valeur retirée du suivi.");
            router.refresh();
          }
        }}
      />
    </div>
  );
}
