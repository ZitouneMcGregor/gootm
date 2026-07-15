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
import { NODE_TYPE_LABELS } from "@/lib/labels";
import type { ActionResult } from "@/lib/action-result";

// Les entreprises et thèmes ont leurs propres nœuds : on ne crée ici que des nœuds « libres ».
const FREE_NODE_OPTIONS = ["SECTEUR", "TENDANCE", "ORGANISATION", "SOURCE"].map((v) => ({
  value: v,
  label: NODE_TYPE_LABELS[v],
}));

export function NodeForm({ graphId, onDone }: { graphId?: string; onDone?: () => void }) {
  const router = useRouter();
  const { toast } = useToast();
  const [state, formAction, pending] = useActionState<
    ActionResult<{ id: string }> | null,
    FormData
  >(createNode, null);

  React.useEffect(() => {
    if (state?.ok) {
      toast("Nœud créé.");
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
      <Field label="Libellé" htmlFor="node-label" required error={fe?.label}>
        <Input id="node-label" name="label" autoFocus placeholder="Refroidissement liquide" />
      </Field>
      <Field label="Type" htmlFor="node-type">
        <Select id="node-type" name="type" defaultValue="TENDANCE" options={FREE_NODE_OPTIONS} />
      </Field>
      <Field label="Description (optionnel)" htmlFor="node-desc" error={fe?.description}>
        <Textarea id="node-desc" name="description" rows={2} />
      </Field>
      <div className="flex justify-end">
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? "…" : "Créer le nœud"}
        </Button>
      </div>
    </form>
  );
}
