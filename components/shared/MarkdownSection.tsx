"use client";

import * as React from "react";
import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { MarkdownPreview } from "./MarkdownPreview";
import { RichTextEditor } from "./RichTextEditor";
import { useToast } from "@/components/ui/Toast";
import type { ActionResult } from "@/lib/action-result";
import { cn } from "@/lib/utils";

export function MarkdownSection({
  title,
  value,
  entityId,
  field,
  action,
  emptyLabel = "Non renseigné.",
  placeholder = "Écris naturellement…",
  minRows = 6,
  starterTemplate,
  starterLabel = "Démarrer avec le modèle",
  className,
  featured = false,
  attachmentTarget,
}: {
  title: string;
  value: string | null | undefined;
  entityId: string;
  field: string;
  action: (id: string, field: string, value: string) => Promise<ActionResult<null>>;
  emptyLabel?: string;
  placeholder?: string;
  minRows?: number;
  starterTemplate?: string;
  starterLabel?: string;
  className?: string;
  featured?: boolean;
  attachmentTarget?: { companyId?: string; themeId?: string };
}) {
  const { toast } = useToast();
  const [editing, setEditing] = React.useState(false);
  const [draft, setDraft] = React.useState(value ?? "");
  const [displayValue, setDisplayValue] = React.useState(value ?? "");
  const [pending, setPending] = React.useState(false);

  React.useEffect(() => {
    if (!editing) {
      setDisplayValue(value ?? "");
      setDraft(value ?? "");
    }
  }, [editing, value]);

  function start(initialValue = displayValue) {
    setDraft(initialValue);
    setEditing(true);
  }

  async function save() {
    setPending(true);
    try {
      const res = await action(entityId, field, draft);
      if (res.ok) {
        toast("Enregistré.");
        setDisplayValue(draft);
        setEditing(false);
      } else {
        toast(res.error, "error");
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <section
      className={cn(
        "rounded-lg border border-border bg-surface",
        featured && "border-border-strong",
        className
      )}
    >
      <div
        className={cn(
          "flex items-center justify-between border-b border-border px-4 py-2.5",
          featured && "bg-surface-2/45"
        )}
      >
        <h3 className={cn("text-sm font-semibold text-text", featured && "text-base")}>{title}</h3>
        {!editing && (
          <Button size="sm" variant="ghost" onClick={() => start()}>
            <Pencil size={13} /> Éditer
          </Button>
        )}
      </div>
      <div className="px-4 py-3">
        {editing ? (
          <div className="space-y-3">
            <RichTextEditor
              value={draft}
              onChange={setDraft}
              placeholder={placeholder}
              ariaLabel={title}
              minHeight={Math.max(180, minRows * 26)}
              compact={minRows < 10}
              autoFocus
              companyId={attachmentTarget?.companyId}
              themeId={attachmentTarget?.themeId}
            />
            <div className="flex justify-end gap-2">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setEditing(false)}
                disabled={pending}
              >
                Annuler
              </Button>
              <Button size="sm" variant="primary" onClick={save} disabled={pending}>
                {pending ? "…" : "Enregistrer"}
              </Button>
            </div>
          </div>
        ) : displayValue.trim() || !starterTemplate ? (
          <MarkdownPreview content={displayValue} emptyLabel={emptyLabel} />
        ) : (
          <div className="flex flex-col items-start gap-3 py-1 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-xl text-sm text-text-muted">{emptyLabel}</p>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => start(starterTemplate)}
              className="shrink-0"
            >
              {starterLabel}
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}
