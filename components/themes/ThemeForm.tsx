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
import type { ActionResult } from "@/lib/action-result";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { themeStatusLabels } from "@/components/i18n/domainLabels";

export function ThemeForm({ theme, onDone }: { theme?: Theme; onDone?: (id: string) => void }) {
  const router = useRouter();
  const { toast } = useToast();
  const { locale } = useLanguage();
  const copy = {
    fr: {
      updated: "Thème mis à jour.",
      created: "Thème créé.",
      name: "Nom",
      example: "Intelligence artificielle",
      description: "Description courte",
      descriptionPlaceholder: "De quoi parle ce thème de recherche ?",
      status: "Statut",
      saving: "Enregistrement…",
      save: "Enregistrer",
      create: "Créer le thème",
    },
    en: {
      updated: "Theme updated.",
      created: "Theme created.",
      name: "Name",
      example: "Artificial intelligence",
      description: "Short description",
      descriptionPlaceholder: "What is this research theme about?",
      status: "Status",
      saving: "Saving…",
      save: "Save",
      create: "Create theme",
    },
    de: {
      updated: "Thema aktualisiert.",
      created: "Thema erstellt.",
      name: "Name",
      example: "Künstliche Intelligenz",
      description: "Kurzbeschreibung",
      descriptionPlaceholder: "Worum geht es in diesem Recherchethema?",
      status: "Status",
      saving: "Wird gespeichert…",
      save: "Speichern",
      create: "Thema erstellen",
    },
  }[locale];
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
      toast(isEdit ? copy.updated : copy.created);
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
      <Field label={copy.name} htmlFor="name" required error={fieldErrors?.name}>
        <Input
          id="name"
          name="name"
          defaultValue={theme?.name}
          autoFocus
          placeholder={copy.example}
        />
      </Field>
      <Field label={copy.description} htmlFor="description" error={fieldErrors?.description}>
        <Textarea
          id="description"
          name="description"
          defaultValue={theme?.description ?? ""}
          rows={2}
          placeholder={copy.descriptionPlaceholder}
        />
      </Field>
      <Field label={copy.status} htmlFor="status">
        <Select
          id="status"
          name="status"
          defaultValue={theme?.status ?? "IDEE"}
          options={Object.entries(themeStatusLabels[locale]).map(([value, label]) => ({
            value,
            label,
          }))}
        />
      </Field>
      <div className="flex justify-end gap-2 pt-1">
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? copy.saving : isEdit ? copy.save : copy.create}
        </Button>
      </div>
    </form>
  );
}
