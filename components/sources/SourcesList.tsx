"use client";

import * as React from "react";
import { ExternalLink, Trash2, Pencil, Plus, Link2, FileText } from "lucide-react";
import type { Source } from "@prisma/client";
import { deleteSource } from "@/app/actions/source";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { EmptyState } from "@/components/shared/EmptyState";
import { SourceForm } from "./SourceForm";
import { useToast } from "@/components/ui/Toast";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { LocalizedDate } from "@/components/i18n/LocalizedText";
import { confidenceLabels, labelFor, sourceTypeLabels } from "@/components/i18n/domainLabels";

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
  const { locale } = useLanguage();
  const copy = {
    fr: {
      add: "Ajouter une source",
      emptyTitle: "Aucune source",
      emptyDescription: "Enregistre les documents et articles qui nourrissent ta recherche.",
      confidence: "Confiance",
      published: "Publié le",
      accessed: "Consulté le",
      editAria: "Modifier la source",
      deleteAria: "Supprimer la source",
      newSource: "Nouvelle source",
      editSource: "Modifier la source",
      deleteTitle: "Supprimer la source ?",
      deleted: "Source supprimée.",
    },
    en: {
      add: "Add source",
      emptyTitle: "No sources",
      emptyDescription: "Save the documents and articles that support your research.",
      confidence: "Confidence",
      published: "Published",
      accessed: "Accessed",
      editAria: "Edit source",
      deleteAria: "Delete source",
      newSource: "New source",
      editSource: "Edit source",
      deleteTitle: "Delete source?",
      deleted: "Source deleted.",
    },
    de: {
      add: "Quelle hinzufügen",
      emptyTitle: "Keine Quellen",
      emptyDescription: "Speichere Dokumente und Artikel, die deine Recherche unterstützen.",
      confidence: "Vertrauen",
      published: "Veröffentlicht am",
      accessed: "Abgerufen am",
      editAria: "Quelle bearbeiten",
      deleteAria: "Quelle löschen",
      newSource: "Neue Quelle",
      editSource: "Quelle bearbeiten",
      deleteTitle: "Quelle löschen?",
      deleted: "Quelle gelöscht.",
    },
  }[locale];
  const [adding, setAdding] = React.useState(false);
  const [editing, setEditing] = React.useState<Source | null>(null);
  const [toDelete, setToDelete] = React.useState<string | null>(null);

  return (
    <div className="space-y-3">
      {sources.length > 0 && (
        <div className="flex justify-end">
          <Button size="sm" variant="secondary" onClick={() => setAdding(true)}>
            <Plus size={14} /> {copy.add}
          </Button>
        </div>
      )}

      {sources.length === 0 ? (
        <EmptyState
          icon={Link2}
          title={copy.emptyTitle}
          description={copy.emptyDescription}
          action={
            <Button size="sm" variant="secondary" onClick={() => setAdding(true)}>
              <Plus size={14} /> {copy.add}
            </Button>
          }
        />
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-surface">
          {sources.map((s) => (
            <li key={s.id} className="group px-4 py-3 transition-colors hover:bg-surface-2">
              <div className="flex items-start gap-3">
                <span className="grid h-8 w-8 flex-shrink-0 place-items-center rounded-lg border border-border bg-surface-2 text-text-faint">
                  <FileText size={14} aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="min-w-0">
                    {s.url ? (
                      <a
                        href={s.url}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="flex max-w-full min-w-0 items-start gap-1 font-medium leading-snug text-text hover:text-accent"
                      >
                        <span className="line-clamp-2 min-w-0 break-words">{s.title}</span>
                        <ExternalLink
                          size={12}
                          className="mt-1 flex-shrink-0 text-text-faint"
                          aria-hidden="true"
                        />
                      </a>
                    ) : (
                      <span className="line-clamp-2 break-words font-medium leading-snug text-text">
                        {s.title}
                      </span>
                    )}
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <Badge tone="neutral">{labelFor(sourceTypeLabels, locale, s.type)}</Badge>
                    <Badge tone={s.confidence === "FORTE" ? "positive" : "neutral"}>
                      {copy.confidence}: {labelFor(confidenceLabels, locale, s.confidence)}
                    </Badge>
                  </div>
                  <div className="mt-1 flex flex-wrap gap-x-3 text-xs text-text-faint">
                    {s.author && <span>{s.author}</span>}
                    {s.publishedAt && (
                      <span>
                        {copy.published} <LocalizedDate value={s.publishedAt} />
                      </span>
                    )}
                    <span>
                      {copy.accessed} <LocalizedDate value={s.accessedAt} />
                    </span>
                  </div>
                  {s.comment && (
                    <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-text-muted">
                      {s.comment}
                    </p>
                  )}
                </div>
                <div className="flex flex-shrink-0 gap-1 transition-opacity md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100">
                  <button
                    onClick={() => setEditing(s)}
                    className="rounded p-1 text-text-faint hover:text-text"
                    aria-label={copy.editAria}
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    onClick={() => setToDelete(s.id)}
                    className="rounded p-1 text-text-faint hover:text-negative"
                    aria-label={copy.deleteAria}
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
        title={copy.newSource}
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
        title={copy.editSource}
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
        title={copy.deleteTitle}
        onConfirm={async () => {
          if (!toDelete) return;
          const res = await deleteSource(toDelete);
          if (res.ok) {
            toast(copy.deleted);
            router.refresh();
          } else {
            toast(res.error, "error");
          }
        }}
      />
    </div>
  );
}
