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
import { RELATION_TYPE_LABELS, RELATION_STRENGTH_LABELS, NODE_TYPE_LABELS, toOptions } from "@/lib/labels";
import type { ActionResult } from "@/lib/action-result";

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
  const [state, formAction, pending] = useActionState<
    ActionResult<{ id: string }> | null,
    FormData
  >(createRelation, null);

  React.useEffect(() => {
    if (state?.ok) {
      toast("Relation créée.");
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
    label: `${n.label} · ${NODE_TYPE_LABELS[n.type] ?? n.type}`,
  }));

  return (
    <form action={formAction} className="space-y-4">
      <Field label="Nœud source" htmlFor="rel-source" required error={fe?.sourceNodeId}>
        <Select
          id="rel-source"
          name="sourceNodeId"
          defaultValue={defaultSourceNodeId ?? ""}
          options={nodeOptions}
          placeholder="Choisir…"
        />
      </Field>
      <Field label="Relation" htmlFor="rel-type">
        <Select id="rel-type" name="type" defaultValue="LIE_A" options={toOptions(RELATION_TYPE_LABELS)} />
      </Field>
      <Field label="Nœud cible" htmlFor="rel-target" required error={fe?.targetNodeId}>
        <Select
          id="rel-target"
          name="targetNodeId"
          defaultValue={defaultTargetNodeId ?? ""}
          options={nodeOptions}
          placeholder="Choisir…"
        />
      </Field>
      <Field label="Intensité" htmlFor="rel-strength">
        <Select
          id="rel-strength"
          name="strength"
          defaultValue="DIRECTE"
          options={toOptions(RELATION_STRENGTH_LABELS)}
        />
      </Field>
      <Field label="Description (optionnel)" htmlFor="rel-desc" error={fe?.description}>
        <Textarea id="rel-desc" name="description" rows={2} placeholder="Précise la nature du lien…" />
      </Field>
      <div className="flex justify-end gap-2">
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? "…" : "Créer la relation"}
        </Button>
      </div>
    </form>
  );
}
