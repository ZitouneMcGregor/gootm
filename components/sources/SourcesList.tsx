"use client";

import * as React from "react";
import { ExternalLink, Trash2, Pencil, Plus, Link2 } from "lucide-react";
import type { Source } from "@prisma/client";
import { deleteSource } from "@/app/actions/source";
import { SOURCE_TYPE_LABELS, CONFIDENCE_LABELS } from "@/lib/labels";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { EmptyState } from "@/components/shared/EmptyState";
import { SourceForm } from "./SourceForm";
import { useToast } from "@/components/ui/Toast";
import { useRouter } from "next/navigation";
import { formatDate } from "@/lib/utils";

export function SourcesList({
  sources,
  companyId,
  themeId,
  noteId,
}: {
  sources: Source[];
  companyId?: string;
  themeId?: string;
  noteId?: string;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [adding, setAdding] = React.useState(false);
  const [editing, setEditing] = React.useState<Source | null>(null);
  const [toDelete, setToDelete] = React.useState<string | null>(null);

  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <Button size="sm" variant="secondary" onClick={() => setAdding(true)}>
          <Plus size={14} /> Ajouter une source
        </Button>
      </div>

      {sources.length === 0 ? (
        <EmptyState
          icon={Link2}
          title="Aucune source"
          description="Enregistre les documents et articles qui nourrissent ta recherche."
          action={
            <Button size="sm" variant="secondary" onClick={() => setAdding(true)}>
              <Plus size={14} /> Ajouter une source
            </Button>
          }
        />
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border">
          {sources.map((s) => (
            <li key={s.id} className="px-4 py-3 hover:bg-surface-2">
              <div className="flex items-start gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {s.url ? (
                      <a
                        href={s.url}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="inline-flex items-center gap-1 font-medium text-text hover:text-accent"
                      >
                        {s.title}
                        <ExternalLink size={12} className="text-text-faint" aria-hidden="true" />
                      </a>
                    ) : (
                      <span className="font-medium text-text">{s.title}</span>
                    )}
                    <Badge tone="neutral">{SOURCE_TYPE_LABELS[s.type] ?? s.type}</Badge>
                    <Badge tone={s.confidence === "FORTE" ? "positive" : "neutral"}>
                      Confiance : {CONFIDENCE_LABELS[s.confidence] ?? s.confidence}
                    </Badge>
                  </div>
                  <div className="mt-1 flex flex-wrap gap-x-3 text-xs text-text-faint">
                    {s.author && <span>{s.author}</span>}
                    {s.publishedAt && <span>Publié le {formatDate(s.publishedAt)}</span>}
                    <span>Consulté le {formatDate(s.accessedAt)}</span>
                  </div>
                  {s.comment && <p className="mt-1.5 text-sm text-text-muted">{s.comment}</p>}
                </div>
                <div className="flex flex-shrink-0 gap-1">
                  <button
                    onClick={() => setEditing(s)}
                    className="rounded p-1 text-text-faint hover:text-text"
                    aria-label="Modifier la source"
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    onClick={() => setToDelete(s.id)}
                    className="rounded p-1 text-text-faint hover:text-negative"
                    aria-label="Supprimer la source"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog
        open={adding}
        onClose={() => setAdding(false)}
        title="Nouvelle source"
        className="max-w-2xl"
      >
        <SourceForm
          companyId={companyId}
          themeId={themeId}
          noteId={noteId}
          onDone={() => setAdding(false)}
        />
      </Dialog>

      <Dialog
        open={!!editing}
        onClose={() => setEditing(null)}
        title="Modifier la source"
        className="max-w-2xl"
      >
        {editing && (
          <SourceForm
            source={editing}
            companyId={companyId}
            themeId={themeId}
            noteId={noteId}
            onDone={() => setEditing(null)}
          />
        )}
      </Dialog>

      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        title="Supprimer la source ?"
        onConfirm={async () => {
          if (!toDelete) return;
          const res = await deleteSource(toDelete);
          if (res.ok) {
            toast("Source supprimée.");
            router.refresh();
          } else {
            toast(res.error, "error");
          }
        }}
      />
    </div>
  );
}
