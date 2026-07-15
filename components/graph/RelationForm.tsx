"use client";

import * as React from "react";
import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { createRelation } from "@/app/actions/graph";
import { Field } from "@/components/ui/Field";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import type { ActionResult } from "@/lib/action-result";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import {
  labelFor,
  nodeTypeLabels,
  relationStrengthLabels,
  relationTypeLabels,
} from "@/components/i18n/domainLabels";

export interface NodeOption {
  id: string;
  label: string;
  type: string;
}

export function RelationForm({
  nodes,
  defaultSourceNodeId,
  defaultTargetNodeId,
  onDone,
}: {
  nodes: NodeOption[];
  defaultSourceNodeId?: string;
  defaultTargetNodeId?: string;
  onDone?: () => void;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const { locale } = useLanguage();
  const copy = {
    fr: {
      created: "Relation créée.",
      source: "Nœud source",
      relation: "Relation",
      target: "Nœud cible",
      choose: "Choisir…",
      strength: "Intensité",
      description: "Description (optionnel)",
      descriptionPlaceholder: "Précise la nature du lien…",
      create: "Créer la relation",
    },
    en: {
      created: "Relationship created.",
      source: "Source node",
      relation: "Relationship",
      target: "Target node",
      choose: "Choose…",
      strength: "Strength",
      description: "Description (optional)",
      descriptionPlaceholder: "Describe the nature of the link…",
      create: "Create relationship",
    },
    de: {
      created: "Beziehung erstellt.",
      source: "Quellknoten",
      relation: "Beziehung",
      target: "Zielknoten",
      choose: "Auswählen…",
      strength: "Intensität",
      description: "Beschreibung (optional)",
      descriptionPlaceholder: "Beschreibe die Art der Verbindung…",
      create: "Beziehung erstellen",
    },
  }[locale];
  const [state, formAction, pending] = useActionState<
    ActionResult<{ id: string }> | null,
    FormData
  >(createRelation, null);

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
  const nodeOptions = nodes.map((n) => ({
    value: n.id,
    label: `${n.label} · ${labelFor(nodeTypeLabels, locale, n.type)}`,
  }));

  return (
    <form action={formAction} className="space-y-4">
      <Field label={copy.source} htmlFor="rel-source" required error={fe?.sourceNodeId}>
        <Select
          id="rel-source"
          name="sourceNodeId"
          defaultValue={defaultSourceNodeId ?? ""}
          options={nodeOptions}
          placeholder={copy.choose}
        />
      </Field>
      <Field label={copy.relation} htmlFor="rel-type">
        <Select
          id="rel-type"
          name="type"
          defaultValue="LIE_A"
          options={Object.entries(relationTypeLabels[locale]).map(([value, label]) => ({
            value,
            label,
          }))}
        />
      </Field>
      <Field label={copy.target} htmlFor="rel-target" required error={fe?.targetNodeId}>
        <Select
          id="rel-target"
          name="targetNodeId"
          defaultValue={defaultTargetNodeId ?? ""}
          options={nodeOptions}
          placeholder={copy.choose}
        />
      </Field>
      <Field label={copy.strength} htmlFor="rel-strength">
        <Select
          id="rel-strength"
          name="strength"
          defaultValue="DIRECTE"
          options={Object.entries(relationStrengthLabels[locale]).map(([value, label]) => ({
            value,
            label,
          }))}
        />
      </Field>
      <Field label={copy.description} htmlFor="rel-desc" error={fe?.description}>
        <Textarea
          id="rel-desc"
          name="description"
          rows={2}
          placeholder={copy.descriptionPlaceholder}
        />
      </Field>
      <div className="flex justify-end gap-2">
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? "…" : copy.create}
        </Button>
      </div>
    </form>
  );
}
