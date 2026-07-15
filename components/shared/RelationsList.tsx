"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, ArrowLeft, Trash2, ExternalLink } from "lucide-react";
import type { RelationView } from "@/lib/queries";
import { deleteRelation } from "@/app/actions/graph";
import { RELATION_TYPE_LABELS, NODE_TYPE_LABELS } from "@/lib/labels";
import { Badge } from "@/components/ui/Badge";
import { ConfirmDialog } from "./ConfirmDialog";
import { useToast } from "@/components/ui/Toast";
import { useRouter } from "next/navigation";
import { EmptyState } from "./EmptyState";
import { Share2 } from "lucide-react";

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
      <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border">
        {relations.map((r) => {
          const href = hrefFor(r);
          return (
            <li key={r.id} className="flex items-center gap-3 px-4 py-2.5 hover:bg-surface-2">
              {r.direction === "out" ? (
                <ArrowRight size={14} className="flex-shrink-0 text-text-faint" aria-hidden="true" />
              ) : (
                <ArrowLeft size={14} className="flex-shrink-0 text-text-faint" aria-hidden="true" />
              )}
              <span className="text-xs text-text-muted">{RELATION_TYPE_LABELS[r.type] ?? r.type}</span>
              <div className="min-w-0 flex-1">
                {href ? (
                  <Link href={href} className="inline-flex items-center gap-1 truncate font-medium text-text hover:text-accent">
                    {r.otherLabel}
                    <ExternalLink size={12} className="text-text-faint" aria-hidden="true" />
                  </Link>
                ) : (
                  <span className="truncate font-medium text-text">{r.otherLabel}</span>
                )}
                {r.description && <p className="truncate text-xs text-text-faint">{r.description}</p>}
              </div>
              <Badge tone="neutral">{NODE_TYPE_LABELS[r.otherType] ?? r.otherType}</Badge>
              {r.strength === "INDIRECTE" && (
                <span className="text-[10px] uppercase text-text-faint">indirecte</span>
              )}
              <button
                onClick={() => setToDelete(r.id)}
                className="rounded p-1 text-text-faint transition-colors hover:text-negative"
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
