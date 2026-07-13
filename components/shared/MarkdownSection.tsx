"use client";

import * as React from "react";
import { Pencil } from "lucide-react";
import { Textarea } from "@/components/ui/Textarea";
import { Button } from "@/components/ui/Button";
import { MarkdownPreview } from "./MarkdownPreview";
import { useToast } from "@/components/ui/Toast";
import type { ActionResult } from "@/lib/action-result";

export function MarkdownSection({
  title,
  value,
  entityId,
  field,
  action,
  emptyLabel = "Non renseigné.",
  placeholder = "Rédige en Markdown…",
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
  const [pending, setPending] = React.useState(false);

  function start() {
    setDraft(value ?? "");
    setEditing(true);
  }

  async function save() {
    setPending(true);
    try {
      const res = await action(entityId, field, draft);
      if (res.ok) {
        toast("Enregistré.");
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
          <div className="space-y-2">
            <Textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              rows={minRows}
              placeholder={placeholder}
              autoFocus
            />
            <div className="flex justify-end gap-2">
              <Button size="sm" variant="ghost" onClick={() => setEditing(false)} disabled={pending}>
                Annuler
              </Button>
              <Button size="sm" variant="primary" onClick={save} disabled={pending}>
                {pending ? "…" : "Enregistrer"}
              </Button>
            </div>
          </div>
        ) : (
          <MarkdownPreview content={value} emptyLabel={emptyLabel} />
        )}
      </div>
    </section>
  );
}
