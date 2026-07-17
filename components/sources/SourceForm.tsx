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
import type { ActionResult } from "@/lib/action-result";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { confidenceLabels, sourceTypeLabels } from "@/components/i18n/domainLabels";
import type { SourceLibraryOptions } from "@/lib/source-queries";

function toDateInput(d: Date | null | undefined): string {
  if (!d) return "";
  return new Date(d).toISOString().slice(0, 10);
}

export function SourceForm({
  source,
  companyId,
  themeId,
  noteId,
  associationOptions,
  onDone,
}: {
  source?: Source;
  companyId?: string;
  themeId?: string;
  noteId?: string;
  associationOptions?: SourceLibraryOptions;
  onDone?: () => void;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const { locale } = useLanguage();
  const copy = {
    fr: {
      updated: "Source mise à jour.",
      created: "Source enregistrée.",
      title: "Titre",
      titleExample: "Rapport annuel 2024",
      type: "Type",
      author: "Auteur / Organisation",
      published: "Date de publication",
      confidence: "Niveau de confiance",
      comment: "À retenir / commentaire personnel",
      associations: "Contexte de recherche",
      company: "Entreprise associée",
      noCompany: "Aucune entreprise",
      theme: "Thème associé",
      noTheme: "Aucun thème",
      note: "Note associée",
      noNote: "Aucune note",
      keepAssociation: "Conserver l'association actuelle",
      save: "Enregistrer",
      add: "Ajouter la source",
    },
    en: {
      updated: "Source updated.",
      created: "Source saved.",
      title: "Title",
      titleExample: "2024 annual report",
      type: "Type",
      author: "Author / Organisation",
      published: "Publication date",
      confidence: "Confidence level",
      comment: "Key takeaway / personal comment",
      associations: "Research context",
      company: "Linked company",
      noCompany: "No company",
      theme: "Linked theme",
      noTheme: "No theme",
      note: "Linked note",
      noNote: "No note",
      keepAssociation: "Keep current link",
      save: "Save",
      add: "Add source",
    },
    de: {
      updated: "Quelle aktualisiert.",
      created: "Quelle gespeichert.",
      title: "Titel",
      titleExample: "Geschäftsbericht 2024",
      type: "Typ",
      author: "Autor / Organisation",
      published: "Veröffentlichungsdatum",
      confidence: "Vertrauensniveau",
      comment: "Kernaussage / persönlicher Kommentar",
      associations: "Recherchekontext",
      company: "Verknüpftes Unternehmen",
      noCompany: "Kein Unternehmen",
      theme: "Verknüpftes Thema",
      noTheme: "Kein Thema",
      note: "Verknüpfte Notiz",
      noNote: "Keine Notiz",
      keepAssociation: "Aktuelle Verknüpfung beibehalten",
      save: "Speichern",
      add: "Quelle hinzufügen",
    },
  }[locale];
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
      toast(isEdit ? copy.updated : copy.created);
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
      {!associationOptions && (
        <>
          {companyId && <input type="hidden" name="companyId" value={companyId} />}
          {themeId && <input type="hidden" name="themeId" value={themeId} />}
          {noteId && <input type="hidden" name="noteId" value={noteId} />}
        </>
      )}

      <Field label={copy.title} htmlFor="src-title" required error={fe?.title}>
        <Input
          id="src-title"
          name="title"
          defaultValue={source?.title}
          autoFocus
          placeholder={copy.titleExample}
        />
      </Field>
      <Field label="URL" htmlFor="src-url" error={fe?.url}>
        <Input
          id="src-url"
          name="url"
          defaultValue={source?.url ?? ""}
          placeholder="https://…"
          inputMode="url"
        />
      </Field>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label={copy.type} htmlFor="src-type">
          <Select
            id="src-type"
            name="type"
            defaultValue={source?.type ?? "AUTRE"}
            options={Object.entries(sourceTypeLabels[locale]).map(([value, label]) => ({
              value,
              label,
            }))}
          />
        </Field>
        <Field label={copy.author} htmlFor="src-author" error={fe?.author}>
          <Input id="src-author" name="author" defaultValue={source?.author ?? ""} />
        </Field>
        <Field label={copy.published} htmlFor="src-pub" error={fe?.publishedAt}>
          <Input
            id="src-pub"
            name="publishedAt"
            type="date"
            defaultValue={toDateInput(source?.publishedAt)}
          />
        </Field>
        <Field label={copy.confidence} htmlFor="src-conf">
          <Select
            id="src-conf"
            name="confidence"
            defaultValue={source?.confidence ?? "MOYENNE"}
            options={Object.entries(confidenceLabels[locale]).map(([value, label]) => ({
              value,
              label,
            }))}
          />
        </Field>
      </div>
      <Field label={copy.comment} htmlFor="src-comment" error={fe?.comment}>
        <Textarea id="src-comment" name="comment" defaultValue={source?.comment ?? ""} rows={2} />
      </Field>
      {associationOptions && (
        <fieldset className="space-y-3 rounded-lg border border-border bg-surface-2/40 p-3">
          <legend className="px-1 text-xs font-semibold uppercase tracking-wide text-text-faint">
            {copy.associations}
          </legend>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label={copy.company} htmlFor="src-company" error={fe?.companyId}>
              <Select
                id="src-company"
                name="companyId"
                defaultValue={source?.companyId ?? companyId ?? ""}
                options={associationOptions.companies}
                placeholder={source?.companyId ? copy.keepAssociation : copy.noCompany}
              />
            </Field>
            <Field label={copy.theme} htmlFor="src-theme" error={fe?.themeId}>
              <Select
                id="src-theme"
                name="themeId"
                defaultValue={source?.themeId ?? themeId ?? ""}
                options={associationOptions.themes}
                placeholder={source?.themeId ? copy.keepAssociation : copy.noTheme}
              />
            </Field>
            <Field
              label={copy.note}
              htmlFor="src-note"
              error={fe?.noteId}
              className="sm:col-span-2"
            >
              <Select
                id="src-note"
                name="noteId"
                defaultValue={source?.noteId ?? noteId ?? ""}
                options={associationOptions.notes}
                placeholder={source?.noteId ? copy.keepAssociation : copy.noNote}
              />
            </Field>
          </div>
        </fieldset>
      )}
      <div className="flex justify-end gap-2">
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? "…" : isEdit ? copy.save : copy.add}
        </Button>
      </div>
    </form>
  );
}
