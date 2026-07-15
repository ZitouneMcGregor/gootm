"use client";

import * as React from "react";
import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { createNode } from "@/app/actions/graph";
import { Field } from "@/components/ui/Field";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import type { ActionResult } from "@/lib/action-result";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { labelFor, nodeTypeLabels } from "@/components/i18n/domainLabels";

// Les entreprises et thèmes ont leurs propres nœuds : on ne crée ici que des nœuds « libres ».
const FREE_NODE_TYPES = ["SECTEUR", "TENDANCE", "ORGANISATION", "SOURCE"];

export function NodeForm({ graphId, onDone }: { graphId?: string; onDone?: () => void }) {
  const router = useRouter();
  const { toast } = useToast();
  const { locale } = useLanguage();
  const copy = {
    fr: {
      created: "Nœud créé.",
      label: "Libellé",
      example: "Refroidissement liquide",
      type: "Type",
      description: "Description (optionnel)",
      create: "Créer le nœud",
    },
    en: {
      created: "Node created.",
      label: "Label",
      example: "Liquid cooling",
      type: "Type",
      description: "Description (optional)",
      create: "Create node",
    },
    de: {
      created: "Knoten erstellt.",
      label: "Bezeichnung",
      example: "Flüssigkeitskühlung",
      type: "Typ",
      description: "Beschreibung (optional)",
      create: "Knoten erstellen",
    },
  }[locale];
  const [state, formAction, pending] = useActionState<
    ActionResult<{ id: string }> | null,
    FormData
  >(createNode, null);

  React.useEffect(() => {
    if (state?.ok) {
      toast(copy.created);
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
      {graphId && <input type="hidden" name="graphId" value={graphId} />}
      <Field label={copy.label} htmlFor="node-label" required error={fe?.label}>
        <Input id="node-label" name="label" autoFocus placeholder={copy.example} />
      </Field>
      <Field label={copy.type} htmlFor="node-type">
        <Select
          id="node-type"
          name="type"
          defaultValue="TENDANCE"
          options={FREE_NODE_TYPES.map((value) => ({
            value,
            label: labelFor(nodeTypeLabels, locale, value),
          }))}
        />
      </Field>
      <Field label={copy.description} htmlFor="node-desc" error={fe?.description}>
        <Textarea id="node-desc" name="description" rows={2} />
      </Field>
      <div className="flex justify-end">
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? "…" : copy.create}
        </Button>
      </div>
    </form>
  );
}
