"use client";

import * as React from "react";
import { useActionState } from "react";
import { useRouter } from "next/navigation";
import type { Theme } from "@prisma/client";
import { createTheme, updateTheme } from "@/app/actions/theme";
import { Field } from "@/components/ui/Field";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { THEME_STATUS_LABELS, toOptions } from "@/lib/labels";
import type { ActionResult } from "@/lib/action-result";

export function ThemeForm({ theme, onDone }: { theme?: Theme; onDone?: (id: string) => void }) {
  const router = useRouter();
  const { toast } = useToast();
  const isEdit = !!theme;

  const action = isEdit
    ? updateTheme.bind(null, theme.id)
    : (createTheme as (
        prev: ActionResult<{ id: string }> | null,
        fd: FormData
      ) => Promise<ActionResult<{ id: string }>>);

  const [state, formAction, pending] = useActionState<
    ActionResult<{ id: string }> | null,
    FormData
  >(action, null);

  React.useEffect(() => {
    if (state?.ok) {
      toast(isEdit ? "Thème mis à jour." : "Thème créé.");
      if (onDone) onDone(state.data.id);
      else router.push(`/themes/${state.data.id}`);
      router.refresh();
    } else if (state && !state.ok) {
      toast(state.error, "error");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  const fieldErrors = state && !state.ok ? state.fieldErrors : undefined;

  return (
    <form action={formAction} className="space-y-4">
      <Field label="Nom" htmlFor="name" required error={fieldErrors?.name}>
        <Input id="name" name="name" defaultValue={theme?.name} autoFocus placeholder="Intelligence artificielle" />
      </Field>
      <Field label="Description courte" htmlFor="description" error={fieldErrors?.description}>
        <Textarea
          id="description"
          name="description"
          defaultValue={theme?.description ?? ""}
          rows={2}
          placeholder="De quoi parle ce thème de recherche ?"
        />
      </Field>
      <Field label="Statut" htmlFor="status">
        <Select
          id="status"
          name="status"
          defaultValue={theme?.status ?? "IDEE"}
          options={toOptions(THEME_STATUS_LABELS)}
        />
      </Field>
      <div className="flex justify-end gap-2 pt-1">
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? "Enregistrement…" : isEdit ? "Enregistrer" : "Créer le thème"}
        </Button>
      </div>
    </form>
  );
}
