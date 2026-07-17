"use client";

import * as React from "react";
import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { MarkdownPreview } from "./MarkdownPreview";
import { RichTextEditor } from "./RichTextEditor";
import { useToast } from "@/components/ui/Toast";
import type { ActionResult } from "@/lib/action-result";

export function MarkdownSection({
  title,
  value,
  entityId,
  field,
  action,
  emptyLabel = "Non renseigné.",
  placeholder = "Écris naturellement…",
  minRows = 6,
}: {
  title: string;
  value: string | null | undefined;
  entityId: string;
  field: string;
  action: (id: string, field: string, value: string) => Promise<ActionResult<null>>;
  emptyLabel?: string;
  placeholder?: string;
  minRows?: number;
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

  function start() {
    setDraft(displayValue);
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
    <section className="rounded-lg border border-border bg-surface">
      <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
        <h3 className="text-sm font-semibold text-text">{title}</h3>
        {!editing && (
          <Button size="sm" variant="ghost" onClick={start}>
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
        ) : (
          <MarkdownPreview content={displayValue} emptyLabel={emptyLabel} />
        )}
      </div>
    </section>
  );
}
