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
import { cn } from "@/lib/utils";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { formatRelativeDate } from "@/components/i18n/LocalizedText";
import { noteTypeLabels } from "@/components/i18n/domainLabels";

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
  const { locale } = useLanguage();
  const copy = {
    fr: {
      untitled: "Sans titre",
      back: "← Notes",
      hidePreview: "Masquer l'aperçu",
      showPreview: "Afficher l'aperçu",
      deleteNote: "Supprimer la note",
      title: "Titre de la note",
      noteType: "Type de note",
      noCompany: "Aucune entreprise",
      linkedCompany: "Entreprise associée",
      noTheme: "Aucun thème",
      linkedTheme: "Thème associé",
      removeTag: "Retirer le tag",
      addTag: "Ajouter un tag…",
      addTagAria: "Ajouter un tag",
      write: "Écrire",
      preview: "Aperçu",
      content: "Écris ta note en Markdown…",
      contentAria: "Contenu de la note",
      emptyPreview: "L'aperçu apparaîtra ici.",
      linkedSources: "Sources liées",
      deleteTitle: "Supprimer la note ?",
      deleteDescription: "Cette note sera définitivement supprimée.",
    },
    en: {
      untitled: "Untitled",
      back: "← Notes",
      hidePreview: "Hide preview",
      showPreview: "Show preview",
      deleteNote: "Delete note",
      title: "Note title",
      noteType: "Note type",
      noCompany: "No company",
      linkedCompany: "Linked company",
      noTheme: "No theme",
      linkedTheme: "Linked theme",
      removeTag: "Remove tag",
      addTag: "Add a tag…",
      addTagAria: "Add a tag",
      write: "Write",
      preview: "Preview",
      content: "Write your note in Markdown…",
      contentAria: "Note content",
      emptyPreview: "The preview will appear here.",
      linkedSources: "Linked sources",
      deleteTitle: "Delete note?",
      deleteDescription: "This note will be permanently deleted.",
    },
    de: {
      untitled: "Ohne Titel",
      back: "← Notizen",
      hidePreview: "Vorschau ausblenden",
      showPreview: "Vorschau anzeigen",
      deleteNote: "Notiz löschen",
      title: "Titel der Notiz",
      noteType: "Notiztyp",
      noCompany: "Kein Unternehmen",
      linkedCompany: "Verknüpftes Unternehmen",
      noTheme: "Kein Thema",
      linkedTheme: "Verknüpftes Thema",
      removeTag: "Tag entfernen",
      addTag: "Tag hinzufügen…",
      addTagAria: "Tag hinzufügen",
      write: "Schreiben",
      preview: "Vorschau",
      content: "Schreibe deine Notiz in Markdown…",
      contentAria: "Inhalt der Notiz",
      emptyPreview: "Die Vorschau erscheint hier.",
      linkedSources: "Verknüpfte Quellen",
      deleteTitle: "Notiz löschen?",
      deleteDescription: "Diese Notiz wird dauerhaft gelöscht.",
    },
  }[locale];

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
      title: title.trim() || copy.untitled,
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
  }, [title, type, content, companyId, themeId, tags, note.id, toast, copy.untitled]);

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
          {copy.back}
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
            {showPreview ? copy.hidePreview : copy.showPreview}
          </Button>
          <Button
            size="sm"
            variant="danger"
            onClick={() => setDeleteOpen(true)}
            aria-label={copy.deleteNote}
          >
            <Trash2 size={14} />
          </Button>
        </div>
      </div>

      {/* Métadonnées */}
      <div className="space-y-3 border-b border-border px-6 py-4">
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={copy.title}
          aria-label={copy.title}
          className="h-11 border-transparent bg-transparent px-0 text-lg font-semibold hover:border-transparent focus:border-transparent"
        />
        <div className="flex flex-wrap items-center gap-2">
          <Select
            className="w-auto"
            value={type}
            onChange={(e) => setType(e.target.value)}
            options={Object.entries(noteTypeLabels[locale]).map(([value, label]) => ({
              value,
              label,
            }))}
            aria-label={copy.noteType}
          />
          <Select
            className="w-auto"
            value={companyId}
            onChange={(e) => setCompanyId(e.target.value)}
            options={companies}
            placeholder={copy.noCompany}
            aria-label={copy.linkedCompany}
          />
          <Select
            className="w-auto"
            value={themeId}
            onChange={(e) => setThemeId(e.target.value)}
            options={themes}
            placeholder={copy.noTheme}
            aria-label={copy.linkedTheme}
          />
        </div>
        {/* Tags */}
        <div className="flex flex-wrap items-center gap-2">
          {tags.map((t) => (
            <Badge key={t} tone="neutral" className="gap-1">
              #{t}
              <button
                onClick={() => setTags((prev) => prev.filter((x) => x !== t))}
                aria-label={`${copy.removeTag} ${t}`}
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
            placeholder={copy.addTag}
            aria-label={copy.addTagAria}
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
            {t === "write" ? copy.write : copy.preview}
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
            placeholder={copy.content}
            aria-label={copy.contentAria}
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
            <MarkdownPreview content={content} emptyLabel={copy.emptyPreview} />
          </div>
        )}
      </div>

      {/* Sources liées */}
      <div className="border-t border-border px-6 py-5">
        <h3 className="mb-3 text-sm font-semibold text-text-muted">{copy.linkedSources}</h3>
        <SourcesList sources={note.sources} noteId={note.id} />
      </div>

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title={copy.deleteTitle}
        description={copy.deleteDescription}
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
  const { locale } = useLanguage();
  const copy = {
    fr: { saving: "Enregistrement…", error: "Erreur d'enregistrement", saved: "Enregistré" },
    en: { saving: "Saving…", error: "Save error", saved: "Saved" },
    de: { saving: "Wird gespeichert…", error: "Fehler beim Speichern", saved: "Gespeichert" },
  }[locale];
  if (state === "saving") {
    return (
      <span className="flex items-center gap-1.5 text-xs text-text-faint">
        <Loader2 size={13} className="animate-spin" /> {copy.saving}
      </span>
    );
  }
  if (state === "error") {
    return (
      <span className="flex items-center gap-1.5 text-xs text-negative">
        <AlertTriangle size={13} /> {copy.error}
      </span>
    );
  }
  return (
    <span className="flex items-center gap-1.5 text-xs text-text-faint">
      <Check size={13} className="text-positive" /> {copy.saved}{" "}
      {formatRelativeDate(lastSaved, locale)}
    </span>
  );
}
