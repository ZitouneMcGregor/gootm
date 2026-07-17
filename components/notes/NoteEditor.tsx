"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  BookOpen,
  Check,
  ChevronDown,
  FilePenLine,
  Layers,
  Loader2,
  Save,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import type { Source } from "@prisma/client";
import { deleteNote, updateNote, type NotePayload } from "@/app/actions/note";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { MarkdownPreview } from "@/components/shared/MarkdownPreview";
import { RichTextEditor } from "@/components/shared/RichTextEditor";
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
  folderId: string | null;
  tags: { id: string; name: string }[];
  sources: Source[];
  createdAt: Date;
  updatedAt: Date;
}

type SaveState = "idle" | "saving" | "saved" | "error";

interface LocalDraft extends NotePayload {
  savedLocallyAt: number;
}

export function NoteEditor({
  note,
  companies,
  themes,
  folders,
}: {
  note: NoteData;
  companies: Option[];
  themes: Option[];
  folders: Option[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const { locale } = useLanguage();
  const copy = {
    fr: {
      untitled: "Sans titre",
      back: "Notes",
      deleteNote: "Supprimer la note",
      title: "Titre de la note",
      noteType: "Type de note",
      noCompany: "Aucune entreprise",
      linkedCompany: "Entreprise associée",
      noTheme: "Aucun thème",
      linkedTheme: "Thème associé",
      noFolder: "Aucun dossier",
      folder: "Dossier",
      removeTag: "Retirer le tag",
      addTag: "Ajouter un tag…",
      addTagAria: "Ajouter un tag",
      edit: "Écrire",
      reading: "Lecture",
      content: "Commence à écrire. Utilise la barre d'outils pour structurer ta recherche…",
      contentAria: "Contenu de la note",
      emptyPreview: "Cette note est encore vide.",
      linkedSources: "Sources et preuves",
      sourcesHelp: "Relie ici les publications qui soutiennent cette note.",
      source: "source",
      sources: "sources",
      deleteTitle: "Supprimer la note ?",
      deleteDescription: "Cette note sera définitivement supprimée.",
      saveNow: "Enregistrer maintenant",
      recovered: "Un brouillon local plus récent a été récupéré.",
      organize: "Contexte de recherche",
    },
    en: {
      untitled: "Untitled",
      back: "Notes",
      deleteNote: "Delete note",
      title: "Note title",
      noteType: "Note type",
      noCompany: "No company",
      linkedCompany: "Linked company",
      noTheme: "No theme",
      linkedTheme: "Linked theme",
      noFolder: "No folder",
      folder: "Folder",
      removeTag: "Remove tag",
      addTag: "Add a tag…",
      addTagAria: "Add a tag",
      edit: "Write",
      reading: "Reading",
      content: "Start writing. Use the toolbar to structure your research…",
      contentAria: "Note content",
      emptyPreview: "This note is still empty.",
      linkedSources: "Sources and evidence",
      sourcesHelp: "Link the publications that support this note.",
      source: "source",
      sources: "sources",
      deleteTitle: "Delete note?",
      deleteDescription: "This note will be permanently deleted.",
      saveNow: "Save now",
      recovered: "A newer local draft was recovered.",
      organize: "Research context",
    },
    de: {
      untitled: "Ohne Titel",
      back: "Notizen",
      deleteNote: "Notiz löschen",
      title: "Titel der Notiz",
      noteType: "Notiztyp",
      noCompany: "Kein Unternehmen",
      linkedCompany: "Verknüpftes Unternehmen",
      noTheme: "Kein Thema",
      linkedTheme: "Verknüpftes Thema",
      noFolder: "Kein Ordner",
      folder: "Ordner",
      removeTag: "Tag entfernen",
      addTag: "Tag hinzufügen…",
      addTagAria: "Tag hinzufügen",
      edit: "Schreiben",
      reading: "Lesen",
      content:
        "Beginne zu schreiben. Nutze die Werkzeugleiste, um deine Recherche zu strukturieren…",
      contentAria: "Inhalt der Notiz",
      emptyPreview: "Diese Notiz ist noch leer.",
      linkedSources: "Quellen und Belege",
      sourcesHelp: "Verknüpfe die Publikationen, die diese Notiz stützen.",
      source: "Quelle",
      sources: "Quellen",
      deleteTitle: "Notiz löschen?",
      deleteDescription: "Diese Notiz wird dauerhaft gelöscht.",
      saveNow: "Jetzt speichern",
      recovered: "Ein neuerer lokaler Entwurf wurde wiederhergestellt.",
      organize: "Recherchekontext",
    },
  }[locale];

  const [title, setTitle] = React.useState(note.title);
  const [type, setType] = React.useState(note.type);
  const [content, setContent] = React.useState(note.content);
  const [companyId, setCompanyId] = React.useState(note.companyId ?? "");
  const [themeId, setThemeId] = React.useState(note.themeId ?? "");
  const [folderId, setFolderId] = React.useState(note.folderId ?? "");
  const [tags, setTags] = React.useState<string[]>(note.tags.map((item) => item.name));
  const [tagDraft, setTagDraft] = React.useState("");
  const [mode, setMode] = React.useState<"edit" | "reading">("edit");
  const [save, setSave] = React.useState<SaveState>("saved");
  const [lastSaved, setLastSaved] = React.useState<Date>(new Date(note.updatedAt));
  const [deleteOpen, setDeleteOpen] = React.useState(false);

  const draftKey = `gootm:note-draft:${note.id}`;
  const saveTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const firstRender = React.useRef(true);
  const requestNumber = React.useRef(0);
  const saveQueue = React.useRef<Promise<void>>(Promise.resolve());

  const payload = React.useMemo<NotePayload>(
    () => ({
      title: title.trim() || copy.untitled,
      type,
      content,
      companyId: companyId || null,
      themeId: themeId || null,
      folderId: folderId || null,
      tags,
    }),
    [companyId, content, copy.untitled, folderId, tags, themeId, title, type]
  );
  const serializedPayload = React.useMemo(() => JSON.stringify(payload), [payload]);
  const lastPersistedPayload = React.useRef(
    JSON.stringify({
      title: note.title,
      type: note.type,
      content: note.content,
      companyId: note.companyId,
      themeId: note.themeId,
      folderId: note.folderId,
      tags: note.tags.map((item) => item.name),
    } satisfies NotePayload)
  );

  // Récupère automatiquement un brouillon local plus récent que la version en
  // base. Aucun dialogue bloquant : l'autosave le consolidera ensuite.
  React.useEffect(() => {
    try {
      const raw = window.localStorage.getItem(draftKey);
      if (!raw) return;
      const draft = JSON.parse(raw) as LocalDraft;
      if (draft.savedLocallyAt <= new Date(note.updatedAt).getTime()) return;
      const candidate: NotePayload = {
        title: draft.title,
        type: draft.type,
        content: draft.content,
        companyId: draft.companyId ?? null,
        themeId: draft.themeId ?? null,
        folderId: draft.folderId ?? null,
        tags: draft.tags ?? [],
      };
      if (JSON.stringify(candidate) === lastPersistedPayload.current) return;
      setTitle(candidate.title);
      setType(candidate.type);
      setContent(candidate.content);
      setCompanyId(candidate.companyId ?? "");
      setThemeId(candidate.themeId ?? "");
      setFolderId(candidate.folderId ?? "");
      setTags(candidate.tags ?? []);
      toast(copy.recovered);
    } catch {
      window.localStorage.removeItem(draftKey);
    }
    // Le brouillon n'est lu qu'au montage de cette note.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftKey, note.id]);

  // Copie locale immédiate : même une fermeture pendant le debounce ne perd
  // pas la dernière phrase.
  React.useEffect(() => {
    if (serializedPayload === lastPersistedPayload.current) return;
    const localDraft: LocalDraft = { ...payload, savedLocallyAt: Date.now() };
    window.localStorage.setItem(draftKey, JSON.stringify(localDraft));
  }, [draftKey, payload, serializedPayload]);

  const doSave = React.useCallback(async () => {
    if (serializedPayload === lastPersistedPayload.current) {
      setSave("saved");
      return;
    }

    const currentRequest = ++requestNumber.current;
    const snapshot = payload;
    const snapshotSerialized = serializedPayload;
    setSave("saving");

    // Les écritures sont sérialisées : une réponse lente ne peut plus écraser
    // une version plus récente.
    const run = saveQueue.current.then(() => updateNote(note.id, snapshot));
    saveQueue.current = run.then(
      () => undefined,
      () => undefined
    );
    const result = await run;
    if (result.ok) {
      lastPersistedPayload.current = snapshotSerialized;
      window.localStorage.removeItem(draftKey);
      setLastSaved(new Date(result.data.updatedAt));
      if (currentRequest === requestNumber.current) setSave("saved");
    } else {
      if (currentRequest === requestNumber.current) setSave("error");
      toast(result.error, "error");
    }
  }, [draftKey, note.id, payload, serializedPayload, toast]);

  React.useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    setSave("idle");
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => void doSave(), 650);
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [doSave]);

  React.useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        if (saveTimer.current) clearTimeout(saveTimer.current);
        void doSave();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [doSave]);

  React.useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (serializedPayload === lastPersistedPayload.current) return;
      event.preventDefault();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [serializedPayload]);

  function addTag(raw: string) {
    const name = raw.trim().replace(/^#/, "");
    if (name && !tags.includes(name)) setTags((current) => [...current, name]);
    setTagDraft("");
  }

  return (
    <div className="min-h-full bg-bg">
      <div className="sticky top-0 z-10 flex min-h-14 flex-wrap items-center gap-3 border-b border-border bg-bg/90 px-4 py-2 backdrop-blur-xl sm:px-6">
        <Link
          href="/notes"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-text-faint hover:text-text"
        >
          <FilePenLine size={14} aria-hidden="true" />
          {copy.back}
        </Link>
        <div className="ml-auto flex items-center gap-2">
          <SavedIndicator state={save} lastSaved={lastSaved} />
          <Button
            size="icon"
            variant="ghost"
            onClick={() => {
              if (saveTimer.current) clearTimeout(saveTimer.current);
              void doSave();
            }}
            aria-label={copy.saveNow}
            title={copy.saveNow}
          >
            <Save size={15} />
          </Button>
          <div className="flex items-center rounded-md border border-border bg-surface p-0.5">
            <button
              type="button"
              onClick={() => setMode("edit")}
              className={cn(
                "flex h-8 items-center gap-1.5 rounded px-2.5 text-xs font-medium",
                mode === "edit" ? "bg-surface-2 text-text" : "text-text-faint hover:text-text"
              )}
            >
              <FilePenLine size={14} /> {copy.edit}
            </button>
            <button
              type="button"
              onClick={() => setMode("reading")}
              className={cn(
                "flex h-8 items-center gap-1.5 rounded px-2.5 text-xs font-medium",
                mode === "reading" ? "bg-surface-2 text-text" : "text-text-faint hover:text-text"
              )}
            >
              <BookOpen size={14} /> {copy.reading}
            </button>
          </div>
          <Button
            size="icon"
            variant="danger"
            onClick={() => setDeleteOpen(true)}
            aria-label={copy.deleteNote}
          >
            <Trash2 size={15} />
          </Button>
        </div>
      </div>

      <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-5 sm:px-6 sm:py-7">
        <header className="space-y-4">
          <Input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder={copy.title}
            aria-label={copy.title}
            className="h-auto border-transparent bg-transparent px-0 py-1 text-2xl font-semibold tracking-tight hover:border-transparent focus:border-transparent sm:text-3xl"
          />

          <div className="rounded-xl border border-border bg-surface p-3 sm:p-4">
            <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-text-faint">
              <Layers size={13} aria-hidden="true" /> {copy.organize}
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
              <Select
                value={type}
                onChange={(event) => setType(event.target.value)}
                options={Object.entries(noteTypeLabels[locale]).map(([value, label]) => ({
                  value,
                  label,
                }))}
                aria-label={copy.noteType}
              />
              <Select
                value={folderId}
                onChange={(event) => setFolderId(event.target.value)}
                options={folders}
                placeholder={copy.noFolder}
                aria-label={copy.folder}
              />
              <Select
                value={companyId}
                onChange={(event) => setCompanyId(event.target.value)}
                options={companies}
                placeholder={copy.noCompany}
                aria-label={copy.linkedCompany}
              />
              <Select
                value={themeId}
                onChange={(event) => setThemeId(event.target.value)}
                options={themes}
                placeholder={copy.noTheme}
                aria-label={copy.linkedTheme}
              />
            </div>

            <div className="mt-3 flex min-h-8 flex-wrap items-center gap-2 border-t border-border pt-3">
              <Tag size={13} className="text-text-faint" aria-hidden="true" />
              {tags.map((item) => (
                <Badge key={item} tone="neutral" className="gap-1 py-1">
                  #{item}
                  <button
                    type="button"
                    onClick={() => setTags((current) => current.filter((tag) => tag !== item))}
                    aria-label={`${copy.removeTag} ${item}`}
                    className="rounded text-text-faint hover:text-negative"
                  >
                    <X size={11} />
                  </button>
                </Badge>
              ))}
              <input
                value={tagDraft}
                onChange={(event) => setTagDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === ",") {
                    event.preventDefault();
                    addTag(tagDraft);
                  } else if (event.key === "Backspace" && !tagDraft && tags.length) {
                    setTags((current) => current.slice(0, -1));
                  }
                }}
                onBlur={() => tagDraft && addTag(tagDraft)}
                placeholder={copy.addTag}
                aria-label={copy.addTagAria}
                className="h-7 min-w-36 flex-1 bg-transparent text-sm text-text placeholder:text-text-faint focus:outline-none"
              />
            </div>
          </div>
        </header>

        {mode === "edit" ? (
          <RichTextEditor
            value={content}
            onChange={setContent}
            placeholder={copy.content}
            ariaLabel={copy.contentAria}
            minHeight={540}
            noteId={note.id}
          />
        ) : (
          <article className="min-h-[540px] rounded-xl border border-border bg-surface px-5 py-6 sm:px-8 sm:py-8">
            <MarkdownPreview content={content} emptyLabel={copy.emptyPreview} />
          </article>
        )}

        <details
          className="group overflow-hidden rounded-xl border border-border bg-surface"
          open={note.sources.length === 0}
        >
          <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-4 marker:hidden sm:px-5">
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-accent-soft text-accent">
              <BookOpen size={16} aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-text">{copy.linkedSources}</span>
              <span className="mt-0.5 block text-xs text-text-muted">{copy.sourcesHelp}</span>
            </span>
            <Badge tone={note.sources.length ? "positive" : "neutral"}>
              {note.sources.length} {note.sources.length === 1 ? copy.source : copy.sources}
            </Badge>
            <ChevronDown
              size={16}
              className="text-text-faint transition-transform group-open:rotate-180"
              aria-hidden="true"
            />
          </summary>
          <div className="border-t border-border p-4 sm:p-5">
            <SourcesList sources={note.sources} noteId={note.id} />
          </div>
        </details>
      </div>

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title={copy.deleteTitle}
        description={copy.deleteDescription}
        onConfirm={async () => {
          window.localStorage.removeItem(draftKey);
          const result = await deleteNote(note.id, "/notes");
          if (result && !result.ok) toast(result.error, "error");
          else router.push("/notes");
        }}
      />
    </div>
  );
}

function SavedIndicator({ state, lastSaved }: { state: SaveState; lastSaved: Date }) {
  const { locale } = useLanguage();
  const copy = {
    fr: {
      saving: "Enregistrement…",
      error: "Échec",
      pending: "Modifications…",
      saved: "Enregistré",
    },
    en: { saving: "Saving…", error: "Failed", pending: "Changes…", saved: "Saved" },
    de: {
      saving: "Wird gespeichert…",
      error: "Fehler",
      pending: "Änderungen…",
      saved: "Gespeichert",
    },
  }[locale];

  if (state === "saving") {
    return (
      <span className="hidden items-center gap-1.5 text-xs text-text-faint sm:flex">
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
  if (state === "idle") {
    return (
      <span className="hidden items-center gap-1.5 text-xs text-text-faint sm:flex">
        <FilePenLine size={13} /> {copy.pending}
      </span>
    );
  }
  return (
    <span className="hidden items-center gap-1.5 text-xs text-text-faint sm:flex">
      <Check size={13} className="text-positive" /> {copy.saved}{" "}
      {formatRelativeDate(lastSaved, locale)}
    </span>
  );
}
