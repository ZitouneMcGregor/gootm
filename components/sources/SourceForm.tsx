"use client";

import * as React from "react";
import { useActionState } from "react";
import { useRouter } from "next/navigation";
import type { Source } from "@prisma/client";
import { createSource, updateSource } from "@/app/actions/source";
import { Field } from "@/components/ui/Field";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { SOURCE_TYPE_LABELS, CONFIDENCE_LABELS, toOptions } from "@/lib/labels";
import type { ActionResult } from "@/lib/action-result";

function toDateInput(d: Date | null | undefined): string {
  if (!d) return "";
  return new Date(d).toISOString().slice(0, 10);
}

export function SourceForm({
  source,
  companyId,
  themeId,
  noteId,
  onDone,
}: {
  source?: Source;
  companyId?: string;
  themeId?: string;
  noteId?: string;
  onDone?: () => void;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const isEdit = !!source;
  const action = isEdit
    ? updateSource.bind(null, source.id)
    : (createSource as (
        p: ActionResult<{ id: string }> | null,
        fd: FormData
      ) => Promise<ActionResult<{ id: string }>>);

  const [state, formAction, pending] = useActionState<
    ActionResult<{ id: string }> | null,
    FormData
  >(action, null);

  React.useEffect(() => {
    if (state?.ok) {
      toast(isEdit ? "Source mise à jour." : "Source enregistrée.");
      onDone?.();
      router.refresh();
    } else if (state && !state.ok) {
      toast(state.error, "error");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  const fe = state && !state.ok ? state.fieldErrors : undefined;

  return (
    <form action={formAction} className="space-y-4">
      {companyId && <input type="hidden" name="companyId" value={companyId} />}
      {themeId && <input type="hidden" name="themeId" value={themeId} />}
      {noteId && <input type="hidden" name="noteId" value={noteId} />}

      <Field label="Titre" htmlFor="src-title" required error={fe?.title}>
        <Input id="src-title" name="title" defaultValue={source?.title} autoFocus placeholder="Rapport annuel 2024" />
      </Field>
      <Field label="URL" htmlFor="src-url" error={fe?.url}>
        <Input id="src-url" name="url" defaultValue={source?.url ?? ""} placeholder="https://…" inputMode="url" />
      </Field>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Type" htmlFor="src-type">
          <Select id="src-type" name="type" defaultValue={source?.type ?? "AUTRE"} options={toOptions(SOURCE_TYPE_LABELS)} />
        </Field>
        <Field label="Auteur / Organisation" htmlFor="src-author" error={fe?.author}>
          <Input id="src-author" name="author" defaultValue={source?.author ?? ""} />
        </Field>
        <Field label="Date de publication" htmlFor="src-pub" error={fe?.publishedAt}>
          <Input id="src-pub" name="publishedAt" type="date" defaultValue={toDateInput(source?.publishedAt)} />
        </Field>
        <Field label="Niveau de confiance" htmlFor="src-conf">
          <Select id="src-conf" name="confidence" defaultValue={source?.confidence ?? "MOYENNE"} options={toOptions(CONFIDENCE_LABELS)} />
        </Field>
      </div>
      <Field label="Commentaire personnel" htmlFor="src-comment" error={fe?.comment}>
        <Textarea id="src-comment" name="comment" defaultValue={source?.comment ?? ""} rows={2} />
      </Field>
      <div className="flex justify-end gap-2">
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? "…" : isEdit ? "Enregistrer" : "Ajouter la source"}
        </Button>
      </div>
    </form>
  );
}
