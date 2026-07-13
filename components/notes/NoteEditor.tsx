"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Check, Loader2, Trash2, Eye, EyeOff, X, AlertTriangle } from "lucide-react";
import type { Source } from "@prisma/client";
import { updateNote, deleteNote, type NotePayload } from "@/app/actions/note";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { MarkdownPreview } from "@/components/shared/MarkdownPreview";
import { SourcesList } from "@/components/sources/SourcesList";
import { useToast } from "@/components/ui/Toast";
import { NOTE_TYPE_LABELS, toOptions } from "@/lib/labels";
import { relativeDate } from "@/lib/utils";
import { cn } from "@/lib/utils";

interface Option {
  value: string;
  label: string;
}

interface NoteData {
  id: string;
  title: string;
  type: string;
  content: string;
  companyId: string | null;
  themeId: string | null;
  tags: { id: string; name: string }[];
  sources: Source[];
  createdAt: Date;
  updatedAt: Date;
}

type SaveState = "idle" | "saving" | "saved" | "error";

export function NoteEditor({
  note,
  companies,
  themes,
}: {
  note: NoteData;
  companies: Option[];
  themes: Option[];
}) {
  const router = useRouter();
  const { toast } = useToast();

  const [title, setTitle] = React.useState(note.title);
  const [type, setType] = React.useState(note.type);
  const [content, setContent] = React.useState(note.content);
  const [companyId, setCompanyId] = React.useState(note.companyId ?? "");
  const [themeId, setThemeId] = React.useState(note.themeId ?? "");
  const [tags, setTags] = React.useState<string[]>(note.tags.map((t) => t.name));
  const [tagDraft, setTagDraft] = React.useState("");

  const [save, setSave] = React.useState<SaveState>("idle");
  const [lastSaved, setLastSaved] = React.useState<Date>(note.updatedAt);
  const [showPreview, setShowPreview] = React.useState(true);
  const [mobileTab, setMobileTab] = React.useState<"write" | "preview">("write");
  const [deleteOpen, setDeleteOpen] = React.useState(false);

  const firstRender = React.useRef(true);
  const saveTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const doSave = React.useCallback(async () => {
    setSave("saving");
    const payload: NotePayload = {
      title: title.trim() || "Sans titre",
      type,
      content,
      companyId: companyId || null,
      themeId: themeId || null,
      tags,
    };
    const res = await updateNote(note.id, payload);
    if (res.ok) {
      setSave("saved");
      setLastSaved(new Date(res.data.updatedAt));
    } else {
      setSave("error");
      toast(res.error, "error");
    }
  }, [title, type, content, companyId, themeId, tags, note.id, toast]);

  // Sauvegarde automatique (debounce)
  React.useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    setSave("idle");
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      doSave();
    }, 800);
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title, type, content, companyId, themeId, tags]);

  // Ctrl/Cmd + S
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (saveTimer.current) clearTimeout(saveTimer.current);
        doSave();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [doSave]);

  function addTag(raw: string) {
    const name = raw.trim().replace(/^#/, "");
    if (name && !tags.includes(name)) setTags((t) => [...t, name]);
    setTagDraft("");
  }

  return (
    <div className="flex min-h-full flex-col">
      {/* Barre supérieure de l'éditeur */}
      <div className="flex flex-wrap items-center gap-3 border-b border-border px-6 py-3">
        <Link href="/notes" className="text-xs text-text-faint hover:text-text">
          ← Notes
        </Link>
        <div className="ml-auto flex items-center gap-3">
          <SavedIndicator state={save} lastSaved={lastSaved} />
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setShowPreview((v) => !v)}
            className="hidden lg:inline-flex"
          >
            {showPreview ? <EyeOff size={14} /> : <Eye size={14} />}
            {showPreview ? "Masquer l'aperçu" : "Afficher l'aperçu"}
          </Button>
          <Button size="sm" variant="danger" onClick={() => setDeleteOpen(true)} aria-label="Supprimer la note">
            <Trash2 size={14} />
          </Button>
        </div>
      </div>

      {/* Métadonnées */}
      <div className="space-y-3 border-b border-border px-6 py-4">
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Titre de la note"
          aria-label="Titre de la note"
          className="h-11 border-transparent bg-transparent px-0 text-lg font-semibold hover:border-transparent focus:border-transparent"
        />
        <div className="flex flex-wrap items-center gap-2">
          <Select
            className="w-auto"
            value={type}
            onChange={(e) => setType(e.target.value)}
            options={toOptions(NOTE_TYPE_LABELS)}
            aria-label="Type de note"
          />
          <Select
            className="w-auto"
            value={companyId}
            onChange={(e) => setCompanyId(e.target.value)}
            options={companies}
            placeholder="Aucune entreprise"
            aria-label="Entreprise associée"
          />
          <Select
            className="w-auto"
            value={themeId}
            onChange={(e) => setThemeId(e.target.value)}
            options={themes}
            placeholder="Aucun thème"
            aria-label="Thème associé"
          />
        </div>
        {/* Tags */}
        <div className="flex flex-wrap items-center gap-2">
          {tags.map((t) => (
            <Badge key={t} tone="neutral" className="gap-1">
              #{t}
              <button
                onClick={() => setTags((prev) => prev.filter((x) => x !== t))}
                aria-label={`Retirer le tag ${t}`}
                className="text-text-faint hover:text-negative"
              >
                <X size={11} />
              </button>
            </Badge>
          ))}
          <input
            value={tagDraft}
            onChange={(e) => setTagDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === ",") {
                e.preventDefault();
                addTag(tagDraft);
              } else if (e.key === "Backspace" && !tagDraft && tags.length) {
                setTags((prev) => prev.slice(0, -1));
              }
            }}
            onBlur={() => tagDraft && addTag(tagDraft)}
            placeholder="Ajouter un tag…"
            aria-label="Ajouter un tag"
            className="h-7 min-w-32 flex-1 bg-transparent text-sm text-text placeholder:text-text-faint focus:outline-none"
          />
        </div>
      </div>

      {/* Onglets mobile */}
      <div className="flex border-b border-border px-6 lg:hidden">
        {(["write", "preview"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setMobileTab(t)}
            className={cn(
              "-mb-px border-b-2 px-3 py-2 text-sm font-medium",
              mobileTab === t ? "border-accent text-text" : "border-transparent text-text-muted"
            )}
          >
            {t === "write" ? "Écrire" : "Aperçu"}
          </button>
        ))}
      </div>

      {/* Zone éditeur + aperçu */}
      <div className="grid flex-1 grid-cols-1 lg:grid-cols-2">
        <div
          className={cn(
            "flex min-h-[55vh] flex-col border-border lg:border-r",
            showPreview ? "lg:col-span-1" : "lg:col-span-2",
            mobileTab === "preview" && "hidden lg:block"
          )}
        >
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Écris ta note en Markdown…"
            aria-label="Contenu de la note"
            className="w-full flex-1 resize-none bg-transparent px-6 py-5 font-mono text-sm leading-relaxed text-text placeholder:text-text-faint focus:outline-none"
          />
        </div>
        {showPreview && (
          <div
            className={cn(
              "min-h-[55vh] overflow-y-auto px-6 py-5",
              mobileTab === "write" && "hidden lg:block"
            )}
          >
            <MarkdownPreview content={content} emptyLabel="L'aperçu apparaîtra ici." />
          </div>
        )}
      </div>

      {/* Sources liées */}
      <div className="border-t border-border px-6 py-5">
        <h3 className="mb-3 text-sm font-semibold text-text-muted">Sources liées</h3>
        <SourcesList sources={note.sources} noteId={note.id} />
      </div>

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Supprimer la note ?"
        description="Cette note sera définitivement supprimée."
        onConfirm={async () => {
          const res = await deleteNote(note.id, "/notes");
          if (res && !res.ok) toast(res.error, "error");
          else router.push("/notes");
        }}
      />
    </div>
  );
}

function SavedIndicator({ state, lastSaved }: { state: SaveState; lastSaved: Date }) {
  if (state === "saving") {
    return (
      <span className="flex items-center gap-1.5 text-xs text-text-faint">
        <Loader2 size={13} className="animate-spin" /> Enregistrement…
      </span>
    );
  }
  if (state === "error") {
    return (
      <span className="flex items-center gap-1.5 text-xs text-negative">
        <AlertTriangle size={13} /> Erreur d&apos;enregistrement
      </span>
    );
  }
  return (
    <span className="flex items-center gap-1.5 text-xs text-text-faint">
      <Check size={13} className="text-positive" /> Enregistré {relativeDate(lastSaved)}
    </span>
  );
}
