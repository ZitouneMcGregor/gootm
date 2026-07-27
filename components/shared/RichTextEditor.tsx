"use client";

import * as React from "react";
import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Markdown } from "@tiptap/markdown";
import { Placeholder } from "@tiptap/extension-placeholder";
import { Image } from "@tiptap/extension-image";
import { TableKit } from "@tiptap/extension-table";
import { TaskItem, TaskList } from "@tiptap/extension-list";
import {
  BetweenHorizontalEnd,
  BetweenVerticalEnd,
  Bold,
  Braces,
  CheckSquare,
  Code2,
  Grid2x2X,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Loader2,
  Minus,
  PanelTopClose,
  Pilcrow,
  Quote,
  Redo2,
  Strikethrough,
  Table2,
  TableColumnsSplit,
  TableRowsSplit,
  Underline,
  Undo2,
  Unlink,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/components/ui/Toast";
import { useLanguage } from "@/components/i18n/LanguageProvider";

export interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  minHeight?: number;
  autoFocus?: boolean;
  compact?: boolean;
  className?: string;
  /** Note à laquelle rattacher les images téléversées (quota + nettoyage). */
  noteId?: string;
  /** Entreprise ou thème auquel rattacher les images d'une section Markdown. */
  companyId?: string;
  themeId?: string;
}

/**
 * Éditeur visuel avec aller-retour Markdown.
 *
 * Markdown reste le format canonique en base, mais il n'est plus imposé à
 * l'utilisateur. Le mode source est conservé comme échappatoire pour les notes
 * historiques ou les syntaxes avancées.
 */
export function RichTextEditor({
  value,
  onChange,
  placeholder,
  ariaLabel,
  minHeight = 320,
  autoFocus = false,
  compact = false,
  className,
  noteId,
  companyId,
  themeId,
}: RichTextEditorProps) {
  const { locale } = useLanguage();
  const { toast } = useToast();
  const copy = {
    fr: {
      visual: "Édition visuelle",
      source: "Markdown",
      paragraph: "Texte normal",
      heading2: "Titre de section",
      heading3: "Sous-titre",
      bold: "Gras",
      italic: "Italique",
      underline: "Souligné",
      strike: "Barré",
      bullets: "Liste à puces",
      ordered: "Liste numérotée",
      tasks: "Checklist",
      quote: "Citation",
      code: "Code",
      link: "Ajouter un lien",
      unlink: "Retirer le lien",
      table: "Insérer un tableau",
      image: "Insérer une image",
      uploading: "Envoi de l'image…",
      uploadFailed: "Impossible d'envoyer l'image.",
      addRow: "Ajouter une ligne",
      deleteRow: "Supprimer la ligne",
      addColumn: "Ajouter une colonne",
      deleteColumn: "Supprimer la colonne",
      toggleHeader: "Ligne d'en-tête",
      deleteTable: "Supprimer le tableau",
      divider: "Séparateur",
      undo: "Annuler",
      redo: "Rétablir",
      linkPlaceholder: "https://…",
      applyLink: "Appliquer le lien",
      advancedMode: "Afficher le Markdown source",
      visualMode: "Revenir à l'édition visuelle",
      words: "mots",
    },
    en: {
      visual: "Visual editor",
      source: "Markdown",
      paragraph: "Normal text",
      heading2: "Section heading",
      heading3: "Subheading",
      bold: "Bold",
      italic: "Italic",
      underline: "Underline",
      strike: "Strikethrough",
      bullets: "Bullet list",
      ordered: "Numbered list",
      tasks: "Checklist",
      quote: "Quote",
      code: "Code",
      link: "Add link",
      unlink: "Remove link",
      table: "Insert table",
      image: "Insert image",
      uploading: "Uploading image…",
      uploadFailed: "Could not upload the image.",
      addRow: "Add row",
      deleteRow: "Delete row",
      addColumn: "Add column",
      deleteColumn: "Delete column",
      toggleHeader: "Header row",
      deleteTable: "Delete table",
      divider: "Divider",
      undo: "Undo",
      redo: "Redo",
      linkPlaceholder: "https://…",
      applyLink: "Apply link",
      advancedMode: "Show Markdown source",
      visualMode: "Return to visual editing",
      words: "words",
    },
    de: {
      visual: "Visueller Editor",
      source: "Markdown",
      paragraph: "Normaler Text",
      heading2: "Abschnittsüberschrift",
      heading3: "Untertitel",
      bold: "Fett",
      italic: "Kursiv",
      underline: "Unterstrichen",
      strike: "Durchgestrichen",
      bullets: "Aufzählung",
      ordered: "Nummerierte Liste",
      tasks: "Checkliste",
      quote: "Zitat",
      code: "Code",
      link: "Link hinzufügen",
      unlink: "Link entfernen",
      table: "Tabelle einfügen",
      image: "Bild einfügen",
      uploading: "Bild wird hochgeladen…",
      uploadFailed: "Bild konnte nicht hochgeladen werden.",
      addRow: "Zeile hinzufügen",
      deleteRow: "Zeile löschen",
      addColumn: "Spalte hinzufügen",
      deleteColumn: "Spalte löschen",
      toggleHeader: "Kopfzeile",
      deleteTable: "Tabelle löschen",
      divider: "Trennlinie",
      undo: "Rückgängig",
      redo: "Wiederholen",
      linkPlaceholder: "https://…",
      applyLink: "Link anwenden",
      advancedMode: "Markdown-Quelle anzeigen",
      visualMode: "Zur visuellen Bearbeitung zurückkehren",
      words: "Wörter",
    },
  }[locale];

  const [mode, setMode] = React.useState<"visual" | "source">("visual");
  const [linkOpen, setLinkOpen] = React.useState(false);
  const [linkValue, setLinkValue] = React.useState("");
  const [uploading, setUploading] = React.useState(false);
  const lastEmitted = React.useRef(value);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const editorRef = React.useRef<Editor | null>(null);

  // Téléverse des images vers /api/uploads puis les insère à la position du
  // curseur. Utilisé par le bouton de la barre d'outils, le collage et le
  // glisser-déposer.
  const uploadImages = React.useCallback(
    async (files: File[]) => {
      const images = files.filter((file) => file.type.startsWith("image/"));
      if (images.length === 0) return;
      setUploading(true);
      try {
        for (const file of images) {
          const data = new FormData();
          data.append("file", file);
          if (noteId) data.append("noteId", noteId);
          if (companyId) data.append("companyId", companyId);
          if (themeId) data.append("themeId", themeId);
          try {
            const response = await fetch("/api/uploads", { method: "POST", body: data });
            const json = (await response.json().catch(() => null)) as {
              url?: string;
              error?: string;
            } | null;
            if (!response.ok || !json?.url) {
              toast(json?.error ?? copy.uploadFailed, "error");
              continue;
            }
            editorRef.current
              ?.chain()
              .focus()
              .setImage({ src: json.url, alt: file.name.replace(/\.[a-z0-9]+$/i, "") })
              .run();
          } catch {
            toast(copy.uploadFailed, "error");
          }
        }
      } finally {
        setUploading(false);
      }
    },
    [companyId, noteId, themeId, toast, copy.uploadFailed]
  );
  // Les gestionnaires de collage / drop sont capturés une seule fois par
  // TipTap : on passe par une ref pour toujours appeler la version à jour.
  const uploadImagesRef = React.useRef(uploadImages);
  uploadImagesRef.current = uploadImages;

  const editor = useEditor({
    immediatelyRender: false,
    // Les états actifs de la barre d'outils (gras, tableau…) doivent suivre la
    // sélection : on rend à chaque transaction (défaut désactivé en TipTap v3).
    shouldRerenderOnTransaction: true,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        link: {
          openOnClick: false,
          autolink: true,
          defaultProtocol: "https",
          HTMLAttributes: {
            rel: "noreferrer noopener",
            target: "_blank",
          },
        },
      }),
      Markdown,
      Placeholder.configure({ placeholder: placeholder ?? "" }),
      TaskList,
      TaskItem.configure({ nested: true }),
      TableKit.configure({
        table: { resizable: false },
      }),
      Image.configure({ allowBase64: false }),
    ],
    content: value,
    contentType: "markdown",
    autofocus: autoFocus ? "end" : false,
    editorProps: {
      attributes: {
        class: "rich-editor__content prose-gootm focus:outline-none",
        "aria-label": ariaLabel ?? placeholder ?? "Éditeur de texte",
      },
      handlePaste: (_view, event) => {
        const files = Array.from(event.clipboardData?.files ?? []);
        if (files.some((file) => file.type.startsWith("image/"))) {
          event.preventDefault();
          void uploadImagesRef.current(files);
          return true;
        }
        return false;
      },
      handleDrop: (_view, event, _slice, moved) => {
        if (moved) return false;
        const files = Array.from(event.dataTransfer?.files ?? []);
        if (files.some((file) => file.type.startsWith("image/"))) {
          event.preventDefault();
          void uploadImagesRef.current(files);
          return true;
        }
        return false;
      },
    },
    onUpdate: ({ editor: currentEditor }) => {
      const markdown = currentEditor.getMarkdown();
      lastEmitted.current = markdown;
      onChange(markdown);
    },
  });
  editorRef.current = editor;

  // Synchronise seulement les changements externes (changement de note,
  // annulation d'un formulaire…), jamais chaque frappe renvoyée au parent.
  React.useEffect(() => {
    if (!editor || mode !== "visual" || value === lastEmitted.current) return;
    const current = editor.getMarkdown();
    if (current !== value) {
      editor.commands.setContent(value, { contentType: "markdown", emitUpdate: false });
    }
    lastEmitted.current = value;
  }, [editor, mode, value]);

  function switchMode(next: "visual" | "source") {
    if (!editor || next === mode) return;
    if (next === "visual") {
      editor.commands.setContent(value, { contentType: "markdown", emitUpdate: false });
      lastEmitted.current = value;
    }
    setLinkOpen(false);
    setMode(next);
  }

  function openLinkEditor() {
    if (!editor) return;
    const href = editor.getAttributes("link").href as string | undefined;
    setLinkValue(href ?? "");
    setLinkOpen(true);
  }

  function applyLink() {
    if (!editor) return;
    const href = linkValue.trim();
    if (!href) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
    } else {
      const normalized = /^(https?:\/\/|mailto:)/i.test(href) ? href : `https://${href}`;
      editor.chain().focus().extendMarkRange("link").setLink({ href: normalized }).run();
    }
    setLinkOpen(false);
  }

  const wordCount = React.useMemo(() => {
    const plain = value
      .replace(/```[\s\S]*?```/g, " ")
      .replace(/[#>*_`~\[\]()|-]/g, " ")
      .trim();
    return plain ? plain.split(/\s+/).length : 0;
  }, [value]);

  return (
    <div
      className={cn("rich-editor overflow-hidden rounded-lg border border-border bg-bg", className)}
    >
      <div className="flex min-h-11 flex-wrap items-center gap-1 border-b border-border bg-surface/80 px-2 py-1.5">
        <div className="mr-1 flex items-center rounded-md border border-border bg-bg p-0.5">
          <ModeButton
            active={mode === "visual"}
            label={copy.visual}
            onClick={() => switchMode("visual")}
          >
            <Pilcrow size={14} />
            <span className="hidden sm:inline">{copy.visual}</span>
          </ModeButton>
          <ModeButton
            active={mode === "source"}
            label={copy.advancedMode}
            onClick={() => switchMode("source")}
          >
            <Braces size={14} />
            <span className="hidden xl:inline">{copy.source}</span>
          </ModeButton>
        </div>

        {mode === "visual" && editor && (
          <>
            <ToolbarButton
              label={copy.paragraph}
              active={editor.isActive("paragraph")}
              onClick={() => editor.chain().focus().setParagraph().run()}
            >
              <Pilcrow size={15} />
            </ToolbarButton>
            <ToolbarButton
              label={copy.heading2}
              active={editor.isActive("heading", { level: 2 })}
              onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
            >
              <Heading2 size={15} />
            </ToolbarButton>
            <ToolbarButton
              label={copy.heading3}
              active={editor.isActive("heading", { level: 3 })}
              onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
            >
              <Heading3 size={15} />
            </ToolbarButton>
            <ToolbarDivider />
            <ToolbarButton
              label={copy.bold}
              active={editor.isActive("bold")}
              onClick={() => editor.chain().focus().toggleBold().run()}
            >
              <Bold size={15} />
            </ToolbarButton>
            <ToolbarButton
              label={copy.italic}
              active={editor.isActive("italic")}
              onClick={() => editor.chain().focus().toggleItalic().run()}
            >
              <Italic size={15} />
            </ToolbarButton>
            {!compact && (
              <>
                <ToolbarButton
                  label={copy.underline}
                  active={editor.isActive("underline")}
                  onClick={() => editor.chain().focus().toggleUnderline().run()}
                >
                  <Underline size={15} />
                </ToolbarButton>
                <ToolbarButton
                  label={copy.strike}
                  active={editor.isActive("strike")}
                  onClick={() => editor.chain().focus().toggleStrike().run()}
                >
                  <Strikethrough size={15} />
                </ToolbarButton>
              </>
            )}
            <ToolbarDivider />
            <ToolbarButton
              label={copy.bullets}
              active={editor.isActive("bulletList")}
              onClick={() => editor.chain().focus().toggleBulletList().run()}
            >
              <List size={15} />
            </ToolbarButton>
            <ToolbarButton
              label={copy.ordered}
              active={editor.isActive("orderedList")}
              onClick={() => editor.chain().focus().toggleOrderedList().run()}
            >
              <ListOrdered size={15} />
            </ToolbarButton>
            <ToolbarButton
              label={copy.tasks}
              active={editor.isActive("taskList")}
              onClick={() => editor.chain().focus().toggleTaskList().run()}
            >
              <CheckSquare size={15} />
            </ToolbarButton>
            <ToolbarButton
              label={copy.quote}
              active={editor.isActive("blockquote")}
              onClick={() => editor.chain().focus().toggleBlockquote().run()}
            >
              <Quote size={15} />
            </ToolbarButton>
            {!compact && (
              <ToolbarButton
                label={copy.code}
                active={editor.isActive("codeBlock")}
                onClick={() => editor.chain().focus().toggleCodeBlock().run()}
              >
                <Code2 size={15} />
              </ToolbarButton>
            )}
            <ToolbarDivider />
            <ToolbarButton
              label={copy.link}
              active={editor.isActive("link")}
              onClick={openLinkEditor}
            >
              <Link2 size={15} />
            </ToolbarButton>
            {editor.isActive("link") && (
              <ToolbarButton
                label={copy.unlink}
                onClick={() => editor.chain().focus().unsetLink().run()}
              >
                <Unlink size={15} />
              </ToolbarButton>
            )}
            <ToolbarButton
              label={uploading ? copy.uploading : copy.image}
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
            >
              {uploading ? <Loader2 size={15} className="animate-spin" /> : <ImagePlus size={15} />}
            </ToolbarButton>
            {!compact && (
              <>
                <ToolbarButton
                  label={copy.table}
                  active={editor.isActive("table")}
                  onClick={() =>
                    editor
                      .chain()
                      .focus()
                      .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
                      .run()
                  }
                >
                  <Table2 size={15} />
                </ToolbarButton>
                <ToolbarButton
                  label={copy.divider}
                  onClick={() => editor.chain().focus().setHorizontalRule().run()}
                >
                  <Minus size={15} />
                </ToolbarButton>
              </>
            )}
            {editor.isActive("table") && (
              <>
                <ToolbarDivider />
                <ToolbarButton
                  label={copy.addRow}
                  onClick={() => editor.chain().focus().addRowAfter().run()}
                >
                  <BetweenHorizontalEnd size={15} />
                </ToolbarButton>
                <ToolbarButton
                  label={copy.deleteRow}
                  disabled={!editor.can().deleteRow()}
                  onClick={() => editor.chain().focus().deleteRow().run()}
                >
                  <TableRowsSplit size={15} />
                </ToolbarButton>
                <ToolbarButton
                  label={copy.addColumn}
                  onClick={() => editor.chain().focus().addColumnAfter().run()}
                >
                  <BetweenVerticalEnd size={15} />
                </ToolbarButton>
                <ToolbarButton
                  label={copy.deleteColumn}
                  disabled={!editor.can().deleteColumn()}
                  onClick={() => editor.chain().focus().deleteColumn().run()}
                >
                  <TableColumnsSplit size={15} />
                </ToolbarButton>
                <ToolbarButton
                  label={copy.toggleHeader}
                  onClick={() => editor.chain().focus().toggleHeaderRow().run()}
                >
                  <PanelTopClose size={15} />
                </ToolbarButton>
                <ToolbarButton
                  label={copy.deleteTable}
                  onClick={() => editor.chain().focus().deleteTable().run()}
                >
                  <Grid2x2X size={15} />
                </ToolbarButton>
              </>
            )}
            <div className="ml-auto flex items-center gap-0.5">
              <ToolbarButton
                label={copy.undo}
                disabled={!editor.can().chain().focus().undo().run()}
                onClick={() => editor.chain().focus().undo().run()}
              >
                <Undo2 size={15} />
              </ToolbarButton>
              <ToolbarButton
                label={copy.redo}
                disabled={!editor.can().chain().focus().redo().run()}
                onClick={() => editor.chain().focus().redo().run()}
              >
                <Redo2 size={15} />
              </ToolbarButton>
            </div>
          </>
        )}
      </div>

      {linkOpen && mode === "visual" && (
        <div className="flex items-center gap-2 border-b border-border bg-surface px-3 py-2">
          <Link2 size={14} className="text-text-faint" aria-hidden="true" />
          <input
            value={linkValue}
            onChange={(event) => setLinkValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                applyLink();
              }
              if (event.key === "Escape") setLinkOpen(false);
            }}
            placeholder={copy.linkPlaceholder}
            aria-label={copy.link}
            autoFocus
            className="h-8 min-w-0 flex-1 rounded-md border border-border bg-bg px-2.5 text-sm text-text focus:border-accent focus:outline-none"
          />
          <button
            type="button"
            onClick={applyLink}
            className="h-8 rounded-md bg-accent px-3 text-xs font-medium text-white"
          >
            {copy.applyLink}
          </button>
          <button
            type="button"
            onClick={() => setLinkOpen(false)}
            className="grid h-8 w-8 place-items-center rounded-md text-text-faint hover:bg-surface-2 hover:text-text"
            aria-label="Fermer"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {mode === "visual" ? (
        <EditorContent editor={editor} style={{ minHeight }} />
      ) : (
        <textarea
          value={value}
          onChange={(event) => {
            lastEmitted.current = event.target.value;
            onChange(event.target.value);
          }}
          placeholder={placeholder}
          aria-label={ariaLabel ?? placeholder}
          spellCheck
          className="w-full resize-y bg-transparent px-5 py-4 font-mono text-sm leading-7 text-text placeholder:text-text-faint focus:outline-none"
          style={{ minHeight }}
        />
      )}

      <div className="flex items-center justify-between border-t border-border bg-surface/40 px-3 py-1.5 text-[11px] text-text-faint">
        <span>{mode === "visual" ? copy.visual : copy.source}</span>
        <span>
          {wordCount} {copy.words}
        </span>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/gif,image/webp,image/avif"
        multiple
        hidden
        onChange={(event) => {
          const files = Array.from(event.target.files ?? []);
          event.target.value = "";
          void uploadImages(files);
        }}
      />
    </div>
  );
}

function ToolbarButton({
  label,
  active = false,
  disabled = false,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      aria-pressed={active}
      className={cn(
        "grid h-8 w-8 flex-shrink-0 place-items-center rounded-md border text-text-muted transition-colors",
        active
          ? "border-accent/50 bg-accent-soft text-accent"
          : "border-transparent hover:border-border hover:bg-surface-2 hover:text-text",
        "disabled:pointer-events-none disabled:opacity-35"
      )}
    >
      {children}
    </button>
  );
}

function ModeButton({
  active,
  label,
  onClick,
  children,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      aria-pressed={active}
      className={cn(
        "flex h-7 items-center gap-1.5 rounded px-2 text-[11px] font-medium transition-colors",
        active ? "bg-surface-2 text-text shadow-sm" : "text-text-faint hover:text-text"
      )}
    >
      {children}
    </button>
  );
}

function ToolbarDivider() {
  return <span className="mx-0.5 h-5 w-px flex-shrink-0 bg-border" aria-hidden="true" />;
}
