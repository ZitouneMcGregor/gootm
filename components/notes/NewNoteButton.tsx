"use client";

import * as React from "react";
import {
  BookOpenText,
  Building2,
  FileText,
  HelpCircle,
  Lightbulb,
  ListTree,
  Loader2,
  Plus,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { quickCreateNote } from "@/app/actions/note";
import { NOTE_TEMPLATES, type NoteTemplateId } from "@/lib/note-templates";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/components/i18n/LanguageProvider";

const templateIcons: Record<NoteTemplateId, React.ElementType> = {
  blank: FileText,
  "quick-capture": Lightbulb,
  "investment-thesis": Building2,
  "source-brief": BookOpenText,
  "earnings-review": Sparkles,
  "industry-map": ListTree,
  "open-question": HelpCircle,
};

const accentClasses = {
  neutral: "border-border hover:border-border-strong",
  blue: "border-accent/25 hover:border-accent/60",
  green: "border-positive/25 hover:border-positive/60",
  amber: "border-amber-500/25 hover:border-amber-500/60",
  violet: "border-violet-500/25 hover:border-violet-500/60",
};

export function NewNoteButton({
  companyId,
  themeId,
  folderId,
  label,
  variant = "primary",
  iconOnly = false,
  listenForGlobalShortcut = false,
}: {
  companyId?: string;
  themeId?: string;
  folderId?: string;
  label?: string;
  variant?: "primary" | "secondary";
  iconOnly?: boolean;
  listenForGlobalShortcut?: boolean;
}) {
  const [open, setOpen] = React.useState(false);
  const [pendingTemplate, setPendingTemplate] = React.useState<NoteTemplateId | null>(null);
  const [pending, startTransition] = React.useTransition();
  const { locale } = useLanguage();
  const copy = {
    fr: {
      button: "Nouvelle note",
      title: "Que veux-tu approfondir ?",
      description:
        "Choisis un point de départ. La structure reste entièrement modifiable dans l'éditeur visuel.",
      contextual: companyId
        ? "La note sera reliée à cette entreprise."
        : themeId
          ? "La note sera reliée à ce thème."
          : null,
    },
    en: {
      button: "New note",
      title: "What do you want to explore?",
      description:
        "Choose a starting point. You can change the entire structure in the visual editor.",
      contextual: companyId
        ? "The note will be linked to this company."
        : themeId
          ? "The note will be linked to this theme."
          : null,
    },
    de: {
      button: "Neue Notiz",
      title: "Was möchtest du untersuchen?",
      description:
        "Wähle einen Ausgangspunkt. Die gesamte Struktur bleibt im visuellen Editor anpassbar.",
      contextual: companyId
        ? "Die Notiz wird mit diesem Unternehmen verknüpft."
        : themeId
          ? "Die Notiz wird mit diesem Thema verknüpft."
          : null,
    },
  }[locale];
  const resolvedLabel = label ?? copy.button;

  React.useEffect(() => {
    if (!listenForGlobalShortcut) return;
    const openCreator = () => setOpen(true);
    window.addEventListener("gootm:new-note", openCreator);
    return () => window.removeEventListener("gootm:new-note", openCreator);
  }, [listenForGlobalShortcut]);

  function create(templateId: NoteTemplateId) {
    setPendingTemplate(templateId);
    startTransition(() => quickCreateNote({ companyId, themeId, folderId, templateId }));
  }

  return (
    <>
      <Button
        variant={variant}
        size={iconOnly ? "icon" : "sm"}
        disabled={pending}
        onClick={() => setOpen(true)}
        aria-label={resolvedLabel}
      >
        <Plus size={14} />
        {!iconOnly && resolvedLabel}
      </Button>

      <Dialog
        open={open}
        onClose={() => !pending && setOpen(false)}
        title={copy.title}
        description={copy.description}
        className="max-w-3xl"
      >
        <div className="space-y-4">
          {copy.contextual && (
            <p className="rounded-md border border-accent/20 bg-accent-soft/60 px-3 py-2 text-xs text-text-muted">
              {copy.contextual}
            </p>
          )}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {NOTE_TEMPLATES.map((template) => {
              const Icon = templateIcons[template.id];
              const isPending = pending && pendingTemplate === template.id;
              return (
                <button
                  key={template.id}
                  type="button"
                  onClick={() => create(template.id)}
                  disabled={pending}
                  className={cn(
                    "group flex min-h-24 items-start gap-3 rounded-lg border bg-bg p-4 text-left transition-all",
                    "hover:-translate-y-0.5 hover:bg-surface-2 hover:shadow-lg disabled:pointer-events-none disabled:opacity-55",
                    accentClasses[template.accent],
                    template.id === "blank" && "sm:col-span-2 sm:min-h-20"
                  )}
                >
                  <span className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-lg border border-border bg-surface text-text-muted transition-colors group-hover:text-accent">
                    {isPending ? (
                      <Loader2 size={17} className="animate-spin" />
                    ) : (
                      <Icon size={17} />
                    )}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-text">{template.title}</span>
                    <span className="mt-1 block text-xs leading-relaxed text-text-muted">
                      {template.description}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </Dialog>
    </>
  );
}
