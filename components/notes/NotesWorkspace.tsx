"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import {
  ChevronRight,
  CornerUpLeft,
  Files,
  Folder,
  FolderOpen,
  FolderPlus,
  Inbox,
  MoreHorizontal,
  Pencil,
  Plus,
  StickyNote,
  Trash2,
} from "lucide-react";
import type { NoteFolderItem, NoteListItem } from "@/lib/queries";
import {
  createNoteFolder,
  renameNoteFolder,
  deleteNoteFolder,
  moveNoteFolder,
  moveNoteToFolder,
} from "@/app/actions/folder";
import { NewNoteButton } from "@/components/notes/NewNoteButton";
import { NotesFilters } from "@/components/notes/NotesFilters";
import { NoteTypeBadge } from "@/components/shared/Badges";
import { EmptyState } from "@/components/shared/EmptyState";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { Dropdown, DropdownItem } from "@/components/ui/Dropdown";
import { useToast } from "@/components/ui/Toast";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { formatRelativeDate } from "@/components/i18n/LocalizedText";
import { cn } from "@/lib/utils";

const NOTE_DRAG = "application/x-gootm-note";
const FOLDER_DRAG = "application/x-gootm-folder";
const OPEN_FOLDERS_KEY = "gootm:notes-open-folders";

interface Option {
  value: string;
  label: string;
}

interface Copy {
  title: string;
  allNotes: string;
  unfiled: string;
  folders: string;
  newFolder: string;
  folderNamePlaceholder: string;
  rename: string;
  delete: string;
  newSubfolder: string;
  moveToRoot: string;
  moveTo: string;
  removeFromFolder: string;
  deleteFolderTitle: string;
  deleteFolderDescription: string;
  emptyFolderTitle: string;
  emptyFolderDescription: string;
  noMatch: string;
  adjustFilters: string;
  noneYet: string;
  writeFirst: string;
  noteCount: (n: number) => string;
}

const COPY: Record<"fr" | "en" | "de", Copy> = {
  fr: {
    title: "Notes",
    allNotes: "Toutes les notes",
    unfiled: "Non classées",
    folders: "Dossiers",
    newFolder: "Nouveau dossier",
    folderNamePlaceholder: "Nom du dossier…",
    rename: "Renommer",
    delete: "Supprimer",
    newSubfolder: "Nouveau sous-dossier",
    moveToRoot: "Déplacer à la racine",
    moveTo: "Ranger dans…",
    removeFromFolder: "Sortir du dossier",
    deleteFolderTitle: "Supprimer le dossier ?",
    deleteFolderDescription:
      "Ses sous-dossiers seront supprimés. Les notes ne seront pas supprimées : elles reviendront dans « Non classées ».",
    emptyFolderTitle: "Ce dossier est vide",
    emptyFolderDescription: "Glisse des notes ici ou crée-en une nouvelle.",
    noMatch: "Aucune note ne correspond",
    adjustFilters: "Ajuste les filtres.",
    noneYet: "Aucune note pour le moment",
    writeFirst: "Rédige ta première note pour consigner tes recherches.",
    noteCount: (n) => (n === 1 ? "1 note" : `${n} notes`),
  },
  en: {
    title: "Notes",
    allNotes: "All notes",
    unfiled: "Unfiled",
    folders: "Folders",
    newFolder: "New folder",
    folderNamePlaceholder: "Folder name…",
    rename: "Rename",
    delete: "Delete",
    newSubfolder: "New subfolder",
    moveToRoot: "Move to root",
    moveTo: "Move to…",
    removeFromFolder: "Remove from folder",
    deleteFolderTitle: "Delete folder?",
    deleteFolderDescription:
      "Its subfolders will be deleted. Notes are kept: they go back to “Unfiled”.",
    emptyFolderTitle: "This folder is empty",
    emptyFolderDescription: "Drag notes here or create a new one.",
    noMatch: "No notes match",
    adjustFilters: "Adjust the filters.",
    noneYet: "No notes yet",
    writeFirst: "Write your first note to capture your research.",
    noteCount: (n) => (n === 1 ? "1 note" : `${n} notes`),
  },
  de: {
    title: "Notizen",
    allNotes: "Alle Notizen",
    unfiled: "Nicht einsortiert",
    folders: "Ordner",
    newFolder: "Neuer Ordner",
    folderNamePlaceholder: "Ordnername…",
    rename: "Umbenennen",
    delete: "Löschen",
    newSubfolder: "Neuer Unterordner",
    moveToRoot: "Zur Wurzel verschieben",
    moveTo: "Verschieben nach…",
    removeFromFolder: "Aus dem Ordner entfernen",
    deleteFolderTitle: "Ordner löschen?",
    deleteFolderDescription:
      "Seine Unterordner werden gelöscht. Notizen bleiben erhalten und wandern zurück zu „Nicht einsortiert“.",
    emptyFolderTitle: "Dieser Ordner ist leer",
    emptyFolderDescription: "Ziehe Notizen hierher oder erstelle eine neue.",
    noMatch: "Keine passenden Notizen",
    adjustFilters: "Passe die Filter an.",
    noneYet: "Noch keine Notizen",
    writeFirst: "Schreibe deine erste Notiz, um deine Recherche festzuhalten.",
    noteCount: (n) => (n === 1 ? "1 Notiz" : `${n} Notizen`),
  },
};

export function NotesWorkspace({
  notes,
  folders,
  counts,
  companies,
  themes,
  tags,
  activeFolder,
  hasFilters,
}: {
  notes: NoteListItem[];
  folders: NoteFolderItem[];
  counts: { total: number; unfiled: number };
  companies: Option[];
  themes: Option[];
  tags: string[];
  /** undefined = toutes ; "root" = non classées ; sinon id de dossier. */
  activeFolder?: string;
  hasFilters: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { toast } = useToast();
  const { locale } = useLanguage();
  const copy = COPY[locale];
  const [, startTransition] = React.useTransition();

  const byParent = React.useMemo(() => {
    const map = new Map<string | null, NoteFolderItem[]>();
    for (const folder of folders) {
      const key = folder.parentId ?? null;
      const bucket = map.get(key);
      if (bucket) bucket.push(folder);
      else map.set(key, [folder]);
    }
    return map;
  }, [folders]);
  const folderById = React.useMemo(() => new Map(folders.map((f) => [f.id, f])), [folders]);
  const currentFolder = activeFolder && activeFolder !== "root" ? folderById.get(activeFolder) : undefined;

  // Nombre de notes d'un dossier, sous-dossiers compris (affiché dans la sidebar).
  const deepCount = React.useCallback(
    function deep(id: string): number {
      const own = folderById.get(id)?.noteCount ?? 0;
      return (byParent.get(id) ?? []).reduce((sum, child) => sum + deep(child.id), own);
    },
    [byParent, folderById]
  );

  const [open, setOpen] = React.useState<Record<string, boolean>>({});
  React.useEffect(() => {
    try {
      const raw = window.localStorage.getItem(OPEN_FOLDERS_KEY);
      if (raw) setOpen(JSON.parse(raw));
    } catch {
      /* état d'ouverture non critique */
    }
  }, []);
  const toggleOpen = (id: string) => {
    setOpen((current) => {
      const next = { ...current, [id]: !current[id] };
      window.localStorage.setItem(OPEN_FOLDERS_KEY, JSON.stringify(next));
      return next;
    });
  };

  const [creatingIn, setCreatingIn] = React.useState<{ parentId: string | null } | null>(null);
  const [renamingId, setRenamingId] = React.useState<string | null>(null);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);
  const [dragOver, setDragOver] = React.useState<string | null>(null);

  const selectFolder = (value: string | null) => {
    const next = new URLSearchParams(params.toString());
    if (value) next.set("folder", value);
    else next.delete("folder");
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname);
  };

  const run = (action: () => Promise<{ ok: boolean; error?: string } | null>) => {
    startTransition(async () => {
      const result = await action();
      if (result && !result.ok) toast(result.error ?? "Erreur", "error");
    });
  };

  const submitCreate = (name: string) => {
    const parentId = creatingIn?.parentId ?? null;
    setCreatingIn(null);
    if (!name.trim()) return;
    if (parentId) setOpen((current) => ({ ...current, [parentId]: true }));
    run(() => createNoteFolder({ name, parentId }));
  };

  const submitRename = (id: string, name: string) => {
    setRenamingId(null);
    const folder = folderById.get(id);
    if (!name.trim() || !folder || name.trim() === folder.name) return;
    run(() => renameNoteFolder(id, { name, emoji: folder.emoji }));
  };

  // Dépose une note ou un dossier sur une cible (id de dossier, ou null = racine / sans dossier).
  const handleDrop = (event: React.DragEvent, targetId: string | null) => {
    event.preventDefault();
    event.stopPropagation();
    setDragOver(null);
    const noteId = event.dataTransfer.getData(NOTE_DRAG);
    const folderId = event.dataTransfer.getData(FOLDER_DRAG);
    if (noteId) run(() => moveNoteToFolder(noteId, targetId));
    else if (folderId && folderId !== targetId) run(() => moveNoteFolder(folderId, targetId));
  };

  const allowDrop = (event: React.DragEvent, key: string) => {
    if (
      event.dataTransfer.types.includes(NOTE_DRAG) ||
      event.dataTransfer.types.includes(FOLDER_DRAG)
    ) {
      event.preventDefault();
      event.stopPropagation();
      setDragOver(key);
    }
  };

  // Liste aplatie (avec profondeur) pour le menu « Ranger dans… » et les puces mobiles.
  const flatFolders = React.useMemo(() => {
    const rows: Array<NoteFolderItem & { depth: number }> = [];
    const walk = (parentId: string | null, depth: number) => {
      for (const folder of byParent.get(parentId) ?? []) {
        rows.push({ ...folder, depth });
        walk(folder.id, depth + 1);
      }
    };
    walk(null, 0);
    return rows;
  }, [byParent]);

  const renderTree = (parentId: string | null, depth: number): React.ReactNode =>
    (byParent.get(parentId) ?? []).map((folder) => {
      const children = byParent.get(folder.id) ?? [];
      const isOpen = !!open[folder.id];
      const isActive = activeFolder === folder.id;
      const count = deepCount(folder.id);
      return (
        <li key={folder.id}>
          {renamingId === folder.id ? (
            <InlineFolderInput
              defaultValue={folder.name}
              placeholder={copy.folderNamePlaceholder}
              depth={depth}
              onSubmit={(name) => submitRename(folder.id, name)}
              onCancel={() => setRenamingId(null)}
            />
          ) : (
            <div
              draggable
              onDragStart={(event) => {
                event.dataTransfer.setData(FOLDER_DRAG, folder.id);
                event.dataTransfer.effectAllowed = "move";
              }}
              onDragOver={(event) => allowDrop(event, folder.id)}
              onDragLeave={() => setDragOver((current) => (current === folder.id ? null : current))}
              onDrop={(event) => handleDrop(event, folder.id)}
              className={cn(
                "group/folder flex items-center gap-1 rounded-md pr-1 transition-colors",
                isActive ? "bg-accent-soft text-text" : "text-text-muted hover:bg-surface-2",
                dragOver === folder.id && "ring-2 ring-accent/60"
              )}
              style={{ paddingLeft: depth * 14 }}
            >
              <button
                type="button"
                onClick={() => toggleOpen(folder.id)}
                aria-label={folder.name}
                aria-expanded={isOpen}
                tabIndex={-1}
                className={cn(
                  "grid h-6 w-5 flex-shrink-0 place-items-center rounded text-text-faint hover:bg-border/60 hover:text-text",
                  children.length === 0 && "invisible"
                )}
              >
                <ChevronRight
                  size={13}
                  className={cn("transition-transform duration-150", isOpen && "rotate-90")}
                />
              </button>
              <button
                type="button"
                onClick={() => selectFolder(folder.id)}
                className="flex min-w-0 flex-1 items-center gap-2 py-1.5 text-left text-[13px] font-medium"
              >
                <span className="w-4 flex-shrink-0 text-center text-sm leading-none">
                  {folder.emoji ??
                    (isOpen && children.length ? (
                      <FolderOpen size={15} className="text-text-faint" />
                    ) : (
                      <Folder size={15} className="text-text-faint" />
                    ))}
                </span>
                <span className="truncate">{folder.name}</span>
              </button>
              <span className="flex-shrink-0 text-[11px] tabular-nums text-text-faint group-hover/folder:hidden">
                {count > 0 ? count : ""}
              </span>
              <span
                className="hidden flex-shrink-0 items-center group-hover/folder:flex"
                onClick={(event) => event.stopPropagation()}
              >
                <Dropdown
                  trigger={
                    <button
                      type="button"
                      aria-label={`${copy.rename} / ${copy.delete}`}
                      className="grid h-6 w-6 place-items-center rounded text-text-faint hover:bg-border/60 hover:text-text"
                    >
                      <MoreHorizontal size={14} />
                    </button>
                  }
                >
                  <DropdownItem onClick={() => setCreatingIn({ parentId: folder.id })}>
                    <FolderPlus size={14} /> {copy.newSubfolder}
                  </DropdownItem>
                  <DropdownItem onClick={() => setRenamingId(folder.id)}>
                    <Pencil size={14} /> {copy.rename}
                  </DropdownItem>
                  {folder.parentId && (
                    <DropdownItem onClick={() => run(() => moveNoteFolder(folder.id, null))}>
                      <CornerUpLeft size={14} /> {copy.moveToRoot}
                    </DropdownItem>
                  )}
                  <DropdownItem
                    className="text-negative hover:text-negative"
                    onClick={() => setDeletingId(folder.id)}
                  >
                    <Trash2 size={14} /> {copy.delete}
                  </DropdownItem>
                </Dropdown>
              </span>
            </div>
          )}
          {creatingIn?.parentId === folder.id && (
            <InlineFolderInput
              placeholder={copy.folderNamePlaceholder}
              depth={depth + 1}
              onSubmit={submitCreate}
              onCancel={() => setCreatingIn(null)}
            />
          )}
          {isOpen && children.length > 0 && <ul className="mt-0.5 space-y-0.5">{renderTree(folder.id, depth + 1)}</ul>}
        </li>
      );
    });

  const sidebar = (
    <nav aria-label={copy.folders} className="space-y-4 text-sm">
      <ul className="space-y-0.5">
        <li>
          <SidebarItem
            icon={<Files size={15} />}
            label={copy.allNotes}
            count={counts.total}
            active={!activeFolder}
            onClick={() => selectFolder(null)}
          />
        </li>
        <li>
          <SidebarItem
            icon={<Inbox size={15} />}
            label={copy.unfiled}
            count={counts.unfiled}
            active={activeFolder === "root"}
            onClick={() => selectFolder("root")}
            highlight={dragOver === "unfiled"}
            onDragOver={(event) => allowDrop(event, "unfiled")}
            onDragLeave={() => setDragOver((current) => (current === "unfiled" ? null : current))}
            onDrop={(event) => handleDrop(event, null)}
          />
        </li>
      </ul>

      <div
        onDragOver={(event) => allowDrop(event, "root-zone")}
        onDragLeave={() => setDragOver((current) => (current === "root-zone" ? null : current))}
        onDrop={(event) => handleDrop(event, null)}
        className={cn("rounded-lg", dragOver === "root-zone" && "ring-2 ring-accent/60")}
      >
        <div className="mb-1 flex items-center justify-between px-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-text-faint">
            {copy.folders}
          </span>
          <button
            type="button"
            onClick={() => setCreatingIn({ parentId: null })}
            aria-label={copy.newFolder}
            title={copy.newFolder}
            className="grid h-6 w-6 place-items-center rounded text-text-faint transition-colors hover:bg-surface-2 hover:text-text"
          >
            <Plus size={14} />
          </button>
        </div>
        <ul className="space-y-0.5">{renderTree(null, 0)}</ul>
        {creatingIn && creatingIn.parentId === null && (
          <InlineFolderInput
            placeholder={copy.folderNamePlaceholder}
            depth={0}
            onSubmit={submitCreate}
            onCancel={() => setCreatingIn(null)}
          />
        )}
        {folders.length === 0 && !creatingIn && (
          <button
            type="button"
            onClick={() => setCreatingIn({ parentId: null })}
            className="flex w-full items-center gap-2 rounded-md px-1.5 py-1.5 text-[13px] text-text-faint transition-colors hover:bg-surface-2 hover:text-text"
          >
            <FolderPlus size={15} /> {copy.newFolder}
          </button>
        )}
      </div>
    </nav>
  );

  const headerTitle = currentFolder
    ? currentFolder.name
    : activeFolder === "root"
      ? copy.unfiled
      : copy.title;
  const headerEmoji = currentFolder?.emoji;

  return (
    <div className="mx-auto flex w-full max-w-[1500px] items-start gap-6 px-4 py-5 sm:px-6 sm:py-6 lg:px-7">
      <aside className="sticky top-20 hidden max-h-[calc(100vh-6.5rem)] w-60 flex-shrink-0 overflow-y-auto pb-4 lg:block">
        {sidebar}
      </aside>

      <div className="min-w-0 flex-1 space-y-4">
        {/* Sélecteur de dossier compact sur mobile */}
        <div className="flex gap-1.5 overflow-x-auto pb-1 lg:hidden">
          <FolderChip label={copy.allNotes} active={!activeFolder} onClick={() => selectFolder(null)} />
          <FolderChip
            label={copy.unfiled}
            active={activeFolder === "root"}
            onClick={() => selectFolder("root")}
          />
          {flatFolders.map((folder) => (
            <FolderChip
              key={folder.id}
              label={`${folder.emoji ?? "📁"} ${folder.name}`}
              active={activeFolder === folder.id}
              onClick={() => selectFolder(folder.id)}
            />
          ))}
        </div>

        <header className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <h1 className="flex items-center gap-2.5 truncate text-2xl font-semibold tracking-tight text-text">
              {headerEmoji && <span aria-hidden="true">{headerEmoji}</span>}
              {headerTitle}
            </h1>
            <p className="mt-1 text-sm text-text-faint">{copy.noteCount(notes.length)}</p>
          </div>
          <NewNoteButton folderId={currentFolder?.id} />
        </header>

        <NotesFilters companies={companies} themes={themes} tags={tags} />

        {notes.length === 0 ? (
          hasFilters ? (
            <EmptyState icon={StickyNote} title={copy.noMatch} description={copy.adjustFilters} />
          ) : activeFolder && activeFolder !== "root" ? (
            <EmptyState
              icon={FolderOpen}
              title={copy.emptyFolderTitle}
              description={copy.emptyFolderDescription}
              action={<NewNoteButton folderId={currentFolder?.id} />}
            />
          ) : (
            <EmptyState
              icon={StickyNote}
              title={copy.noneYet}
              description={copy.writeFirst}
              action={<NewNoteButton />}
            />
          )
        ) : (
          <ul className="overflow-hidden rounded-xl border border-border bg-surface">
            {notes.map((note) => (
              <NoteRow
                key={note.id}
                note={note}
                locale={locale}
                copy={copy}
                folders={flatFolders}
                showFolder={!activeFolder}
                folderById={folderById}
                onMove={(folderId) => run(() => moveNoteToFolder(note.id, folderId))}
              />
            ))}
          </ul>
        )}
      </div>

      <ConfirmDialog
        open={!!deletingId}
        onClose={() => setDeletingId(null)}
        title={copy.deleteFolderTitle}
        description={copy.deleteFolderDescription}
        onConfirm={async () => {
          const id = deletingId;
          setDeletingId(null);
          if (!id) return;
          if (activeFolder === id) selectFolder(null);
          const result = await deleteNoteFolder(id);
          if (!result.ok) toast(result.error, "error");
        }}
      />
    </div>
  );
}

function SidebarItem({
  icon,
  label,
  count,
  active,
  highlight,
  onClick,
  ...dragProps
}: {
  icon: React.ReactNode;
  label: string;
  count: number;
  active: boolean;
  highlight?: boolean;
  onClick: () => void;
} & Pick<React.HTMLAttributes<HTMLButtonElement>, "onDragOver" | "onDragLeave" | "onDrop">) {
  return (
    <button
      type="button"
      onClick={onClick}
      {...dragProps}
      className={cn(
        "flex w-full items-center gap-2 rounded-md px-1.5 py-1.5 text-[13px] font-medium transition-colors",
        active ? "bg-accent-soft text-text" : "text-text-muted hover:bg-surface-2 hover:text-text",
        highlight && "ring-2 ring-accent/60"
      )}
    >
      <span className="text-text-faint">{icon}</span>
      <span className="min-w-0 flex-1 truncate text-left">{label}</span>
      <span className="text-[11px] tabular-nums text-text-faint">{count > 0 ? count : ""}</span>
    </button>
  );
}

function FolderChip({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex-shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
        active
          ? "border-accent/40 bg-accent-soft text-text"
          : "border-border bg-surface text-text-muted hover:text-text"
      )}
    >
      {label}
    </button>
  );
}

function InlineFolderInput({
  defaultValue = "",
  placeholder,
  depth,
  onSubmit,
  onCancel,
}: {
  defaultValue?: string;
  placeholder: string;
  depth: number;
  onSubmit: (name: string) => void;
  onCancel: () => void;
}) {
  const [value, setValue] = React.useState(defaultValue);
  return (
    <div className="flex items-center gap-2 py-0.5" style={{ paddingLeft: depth * 14 + 4 }}>
      <Folder size={15} className="flex-shrink-0 text-text-faint" />
      <input
        autoFocus
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") onSubmit(value);
          else if (event.key === "Escape") onCancel();
        }}
        onBlur={() => (value.trim() ? onSubmit(value) : onCancel())}
        placeholder={placeholder}
        className="h-7 min-w-0 flex-1 rounded-md border border-accent/50 bg-bg px-2 text-[13px] text-text placeholder:text-text-faint focus:outline-none"
      />
    </div>
  );
}

function NoteRow({
  note,
  locale,
  copy,
  folders,
  folderById,
  showFolder,
  onMove,
}: {
  note: NoteListItem;
  locale: "fr" | "en" | "de";
  copy: Copy;
  folders: Array<NoteFolderItem & { depth: number }>;
  folderById: Map<string, NoteFolderItem>;
  showFolder: boolean;
  onMove: (folderId: string | null) => void;
}) {
  const folder = note.folderId ? folderById.get(note.folderId) : undefined;
  return (
    <li
      draggable
      onDragStart={(event) => {
        event.dataTransfer.setData(NOTE_DRAG, note.id);
        event.dataTransfer.effectAllowed = "move";
      }}
      className="group/note flex items-center gap-2 border-b border-border pr-2 transition-colors last:border-b-0 hover:bg-surface-2"
    >
      <Link href={`/notes/${note.id}`} className="flex min-w-0 flex-1 items-center gap-3 px-4 py-3">
        <StickyNote size={15} className="flex-shrink-0 text-text-faint" aria-hidden="true" />
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="truncate text-sm font-medium text-text">{note.title}</span>
            <NoteTypeBadge type={note.type} />
          </span>
          <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-text-faint">
            {showFolder && folder && (
              <span className="inline-flex items-center gap-1">
                {folder.emoji ?? <Folder size={11} />}
                {folder.name}
              </span>
            )}
            {note.company && <span>{note.company.name}</span>}
            {note.theme && <span>{note.theme.name}</span>}
            {note.tags.map((tag) => (
              <span key={tag.id}>#{tag.name}</span>
            ))}
          </span>
        </span>
        <span className="flex-shrink-0 text-xs text-text-faint">
          {formatRelativeDate(new Date(note.updatedAt), locale)}
        </span>
      </Link>
      <span className="opacity-0 transition-opacity group-hover/note:opacity-100">
        <Dropdown
          trigger={
            <button
              type="button"
              aria-label={copy.moveTo}
              title={copy.moveTo}
              className="grid h-7 w-7 place-items-center rounded text-text-faint hover:bg-border/60 hover:text-text"
            >
              <FolderPlus size={15} />
            </button>
          }
          className="max-h-72 overflow-y-auto"
        >
          {note.folderId && (
            <DropdownItem onClick={() => onMove(null)}>
              <CornerUpLeft size={14} /> {copy.removeFromFolder}
            </DropdownItem>
          )}
          {folders
            .filter((candidate) => candidate.id !== note.folderId)
            .map((candidate) => (
              <DropdownItem key={candidate.id} onClick={() => onMove(candidate.id)}>
                <span style={{ paddingLeft: candidate.depth * 10 }} className="flex items-center gap-2">
                  {candidate.emoji ?? <Folder size={14} className="text-text-faint" />}
                  {candidate.name}
                </span>
              </DropdownItem>
            ))}
        </Dropdown>
      </span>
    </li>
  );
}
