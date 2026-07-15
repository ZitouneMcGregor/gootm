"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { createGraphBlock } from "@/app/actions/graph";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { useToast } from "@/components/ui/Toast";
import { useLanguage } from "@/components/i18n/LanguageProvider";

export interface GraphBlockDraft {
  graphId: string;
  positionX: number;
  positionY: number;
  width: number;
  height: number;
}

export function GraphBlockForm({ draft, onDone }: { draft: GraphBlockDraft; onDone: () => void }) {
  const router = useRouter();
  const { toast } = useToast();
  const { locale } = useLanguage();
  const copy = {
    fr: {
      created: "Bloc créé.",
      size: "Taille dessinée",
      label: "Libellé",
      example: "Fournisseurs critiques",
      description: "Description (optionnel)",
      creating: "Création…",
      create: "Créer le bloc",
    },
    en: {
      created: "Block created.",
      size: "Drawn size",
      label: "Label",
      example: "Critical suppliers",
      description: "Description (optional)",
      creating: "Creating…",
      create: "Create block",
    },
    de: {
      created: "Block erstellt.",
      size: "Gezeichnete Größe",
      label: "Bezeichnung",
      example: "Kritische Lieferanten",
      description: "Beschreibung (optional)",
      creating: "Wird erstellt…",
      create: "Block erstellen",
    },
  }[locale];
  const [pending, setPending] = React.useState(false);

  return (
    <form
      className="space-y-4"
      onSubmit={async (event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        setPending(true);
        const result = await createGraphBlock({
          ...draft,
          label: String(data.get("label") ?? ""),
          description: String(data.get("description") ?? ""),
        });
        setPending(false);
        if (!result.ok) {
          toast(result.error, "error");
          return;
        }
        toast(copy.created);
        onDone();
        router.refresh();
      }}
    >
      <p className="text-xs text-text-faint">
        {copy.size}: {Math.round(draft.width)} × {Math.round(draft.height)}
      </p>
      <Field label={copy.label} htmlFor="block-label" required>
        <Input id="block-label" name="label" autoFocus placeholder={copy.example} />
      </Field>
      <Field label={copy.description} htmlFor="block-description">
        <Textarea id="block-description" name="description" rows={3} />
      </Field>
      <div className="flex justify-end">
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? copy.creating : copy.create}
        </Button>
      </div>
    </form>
  );
}
