"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Pencil, Share2, Plus, Trash2 } from "lucide-react";
import type { Theme, Note, Source } from "@prisma/client";
import { updateThemeField, deleteTheme } from "@/app/actions/theme";
import type { RelationView } from "@/lib/queries";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Tabs } from "@/components/ui/Tabs";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { ThemeStatusBadge } from "@/components/shared/Badges";
import { MarkdownSection } from "@/components/shared/MarkdownSection";
import { RelationsList } from "@/components/shared/RelationsList";
import { SourcesList } from "@/components/sources/SourcesList";
import { NotesMiniList } from "@/components/notes/NotesMiniList";
import { NewNoteButton } from "@/components/notes/NewNoteButton";
import { ThemeForm } from "./ThemeForm";
import { RelationForm, type NodeOption } from "@/components/graph/RelationForm";
import { useToast } from "@/components/ui/Toast";

type FullTheme = Theme & { notes: Note[]; sources: Source[] };

const TABS = [
  { value: "synthese", label: "Synthèse" },
  { value: "relations", label: "Relations" },
  { value: "sources", label: "Sources" },
  { value: "notes", label: "Notes" },
];

export function ThemeDetail({
  theme,
  relations,
  nodes,
  themeNodeId,
}: {
  theme: FullTheme;
  relations: RelationView[];
  nodes: NodeOption[];
  themeNodeId?: string;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [tab, setTab] = React.useState("synthese");
  const [editOpen, setEditOpen] = React.useState(false);
  const [relOpen, setRelOpen] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);

  return (
    <div className="mx-auto w-full max-w-[1500px] space-y-5 px-4 py-5 sm:px-6 sm:py-6 lg:px-7">
      <div className="space-y-3">
        <Link href="/themes" className="text-xs text-text-faint hover:text-text">
          ← Thèmes
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-semibold tracking-tight text-text">{theme.name}</h1>
              <ThemeStatusBadge status={theme.status} />
            </div>
            {theme.description && (
              <p className="mt-2 max-w-2xl text-sm text-text-muted">{theme.description}</p>
            )}
          </div>
          <div className="flex flex-shrink-0 flex-wrap items-center gap-2">
            <Button size="sm" variant="secondary" onClick={() => setEditOpen(true)}>
              <Pencil size={14} /> Modifier
            </Button>
            <NewNoteButton themeId={theme.id} variant="secondary" label="Créer une note" />
            <Button size="sm" variant="secondary" onClick={() => setRelOpen(true)}>
              <Plus size={14} /> Relation
            </Button>
            <Button
              size="sm"
              variant="danger"
              onClick={() => setDeleteOpen(true)}
              aria-label="Supprimer"
            >
              <Trash2 size={14} />
            </Button>
          </div>
        </div>
      </div>

      <Tabs tabs={TABS} value={tab} onValueChange={setTab} />

      {tab === "synthese" && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <MarkdownSection
            title="Hypothèse principale"
            value={theme.mainHypothesis}
            entityId={theme.id}
            attachmentTarget={{ themeId: theme.id }}
            field="mainHypothesis"
            action={updateThemeField}
          />
          <MarkdownSection
            title="Pourquoi c'est important"
            value={theme.whyItMatters}
            entityId={theme.id}
            attachmentTarget={{ themeId: theme.id }}
            field="whyItMatters"
            action={updateThemeField}
          />
          <MarkdownSection
            title="Entreprises bénéficiaires"
            value={theme.beneficiaries}
            entityId={theme.id}
            attachmentTarget={{ themeId: theme.id }}
            field="beneficiaries"
            action={updateThemeField}
          />
          <MarkdownSection
            title="Entreprises pénalisées"
            value={theme.losers}
            entityId={theme.id}
            attachmentTarget={{ themeId: theme.id }}
            field="losers"
            action={updateThemeField}
          />
          <MarkdownSection
            title="Goulots d'étranglement"
            value={theme.bottlenecks}
            entityId={theme.id}
            attachmentTarget={{ themeId: theme.id }}
            field="bottlenecks"
            action={updateThemeField}
          />
          <MarkdownSection
            title="Arguments favorables"
            value={theme.bullArguments}
            entityId={theme.id}
            attachmentTarget={{ themeId: theme.id }}
            field="bullArguments"
            action={updateThemeField}
          />
          <MarkdownSection
            title="Arguments défavorables"
            value={theme.bearArguments}
            entityId={theme.id}
            attachmentTarget={{ themeId: theme.id }}
            field="bearArguments"
            action={updateThemeField}
          />
          <MarkdownSection
            title="Questions ouvertes"
            value={theme.openQuestions}
            entityId={theme.id}
            attachmentTarget={{ themeId: theme.id }}
            field="openQuestions"
            action={updateThemeField}
          />
        </div>
      )}

      {tab === "relations" && (
        <div className="space-y-3">
          <div className="flex justify-end gap-2">
            {themeNodeId && (
              <Link href={`/graph?focus=${themeNodeId}`}>
                <Button size="sm" variant="secondary">
                  <Share2 size={14} /> Voir dans le graphe
                </Button>
              </Link>
            )}
            <Button size="sm" variant="secondary" onClick={() => setRelOpen(true)}>
              <Plus size={14} /> Ajouter une relation
            </Button>
          </div>
          <RelationsList relations={relations} />
        </div>
      )}

      {tab === "sources" && <SourcesList sources={theme.sources} themeId={theme.id} />}

      {tab === "notes" && (
        <div className="space-y-3">
          <div className="flex justify-end">
            <NewNoteButton themeId={theme.id} label="Créer une note" variant="secondary" />
          </div>
          <NotesMiniList notes={theme.notes} />
        </div>
      )}

      <Dialog
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Modifier le thème"
        className="max-w-xl"
      >
        <ThemeForm theme={theme} onDone={() => setEditOpen(false)} />
      </Dialog>

      <Dialog
        open={relOpen}
        onClose={() => setRelOpen(false)}
        title="Nouvelle relation"
        className="max-w-xl"
      >
        <RelationForm
          nodes={nodes}
          defaultSourceNodeId={themeNodeId}
          onDone={() => setRelOpen(false)}
        />
      </Dialog>

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title={`Supprimer « ${theme.name} » ?`}
        description="Le thème et son nœud de graphe seront supprimés. Les notes et sources seront déliées. Action irréversible."
        onConfirm={async () => {
          const res = await deleteTheme(theme.id);
          if (res && !res.ok) toast(res.error, "error");
          else router.push("/themes");
        }}
      />
    </div>
  );
}
