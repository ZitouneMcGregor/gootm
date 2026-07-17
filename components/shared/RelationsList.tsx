"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, ArrowLeft, Trash2, ExternalLink, Share2 } from "lucide-react";
import type { RelationView } from "@/lib/queries";
import { deleteRelation } from "@/app/actions/graph";
import { RELATION_TYPE_LABELS, NODE_TYPE_LABELS } from "@/lib/labels";
import { Badge } from "@/components/ui/Badge";
import { ConfirmDialog } from "./ConfirmDialog";
import { useToast } from "@/components/ui/Toast";
import { useRouter } from "next/navigation";
import { EmptyState } from "./EmptyState";

export function RelationsList({ relations }: { relations: RelationView[] }) {
  const router = useRouter();
  const { toast } = useToast();
  const [toDelete, setToDelete] = React.useState<string | null>(null);

  if (relations.length === 0) {
    return (
      <EmptyState
        icon={Share2}
        title="Aucune relation"
        description="Relie cet élément à des entreprises, secteurs ou tendances via le graphe."
      />
    );
  }

  function hrefFor(r: RelationView): string | null {
    if (r.otherCompanyId) return `/companies/${r.otherCompanyId}`;
    if (r.otherThemeId) return `/themes/${r.otherThemeId}`;
    return null;
  }

  return (
    <>
      <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-surface">
        {relations.map((r) => {
          const href = hrefFor(r);
          return (
            <li
              key={r.id}
              className="group grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3 px-4 py-3 transition-colors hover:bg-surface-2"
            >
              <span className="mt-1">
                {r.direction === "out" ? (
                  <ArrowRight size={14} className="text-text-faint" aria-hidden="true" />
                ) : (
                  <ArrowLeft size={14} className="text-text-faint" aria-hidden="true" />
                )}
              </span>
              <div className="min-w-0">
                {href ? (
                  <Link
                    href={href}
                    className="inline-flex max-w-full min-w-0 items-center gap-1 font-semibold text-text hover:text-accent"
                  >
                    <span className="truncate">{r.otherLabel}</span>
                    <ExternalLink
                      size={12}
                      className="flex-shrink-0 text-text-faint"
                      aria-hidden="true"
                    />
                  </Link>
                ) : (
                  <span className="block truncate font-semibold text-text">{r.otherLabel}</span>
                )}
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                  <span className="text-xs text-text-muted">
                    {RELATION_TYPE_LABELS[r.type] ?? r.type}
                  </span>
                  <Badge tone="neutral">{NODE_TYPE_LABELS[r.otherType] ?? r.otherType}</Badge>
                  {r.strength === "INDIRECTE" && (
                    <span className="text-[10px] uppercase tracking-wide text-text-faint">
                      indirecte
                    </span>
                  )}
                </div>
                {r.description && (
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-text-faint">
                    {r.description}
                  </p>
                )}
              </div>
              <button
                onClick={() => setToDelete(r.id)}
                className="rounded p-1 text-text-faint transition-[color,opacity] hover:text-negative md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100"
                aria-label="Supprimer la relation"
              >
                <Trash2 size={14} />
              </button>
            </li>
          );
        })}
      </ul>

      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        title="Supprimer la relation ?"
        description="Cette relation sera retirée du graphe. Action irréversible."
        onConfirm={async () => {
          if (!toDelete) return;
          const res = await deleteRelation(toDelete);
          if (res.ok) {
            toast("Relation supprimée.");
            router.refresh();
          } else {
            toast(res.error, "error");
          }
        }}
      />
    </>
  );
}
