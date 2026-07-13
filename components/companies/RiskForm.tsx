"use client";

import * as React from "react";
import { useActionState } from "react";
import { useRouter } from "next/navigation";
import type { Risk } from "@prisma/client";
import { createRisk, updateRisk } from "@/app/actions/risk";
import { Field } from "@/components/ui/Field";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { RISK_LEVEL_LABELS, RISK_STATUS_LABELS, toOptions } from "@/lib/labels";
import type { ActionResult } from "@/lib/action-result";

export function RiskForm({
  companyId,
  risk,
  onDone,
}: {
  companyId: string;
  risk?: Risk;
  onDone?: () => void;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const isEdit = !!risk;
  const action = isEdit
    ? updateRisk.bind(null, risk.id)
    : (createRisk as (
        p: ActionResult<{ id: string }> | null,
        fd: FormData
      ) => Promise<ActionResult<{ id: string }>>);

  const [state, formAction, pending] = useActionState<
    ActionResult<{ id: string }> | null,
    FormData
  >(action, null);

  React.useEffect(() => {
    if (state?.ok) {
      toast(isEdit ? "Risque mis à jour." : "Risque enregistré.");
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
      <input type="hidden" name="companyId" value={companyId} />
      <Field label="Titre" htmlFor="risk-title" required error={fe?.title}>
        <Input id="risk-title" name="title" defaultValue={risk?.title} autoFocus placeholder="Dépendance à un client majeur" />
      </Field>
      <Field label="Description" htmlFor="risk-desc" error={fe?.description}>
        <Textarea id="risk-desc" name="description" defaultValue={risk?.description ?? ""} rows={3} />
      </Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Probabilité" htmlFor="risk-proba">
          <Select id="risk-proba" name="probability" defaultValue={risk?.probability ?? "MOYEN"} options={toOptions(RISK_LEVEL_LABELS)} />
        </Field>
        <Field label="Impact" htmlFor="risk-impact">
          <Select id="risk-impact" name="impact" defaultValue={risk?.impact ?? "MOYEN"} options={toOptions(RISK_LEVEL_LABELS)} />
        </Field>
      </div>
      <Field label="Indicateurs à surveiller" htmlFor="risk-watch" error={fe?.watchIndicators}>
        <Textarea id="risk-watch" name="watchIndicators" defaultValue={risk?.watchIndicators ?? ""} rows={2} />
      </Field>
      <Field label="Statut" htmlFor="risk-status">
        <Select id="risk-status" name="status" defaultValue={risk?.status ?? "ACTIF"} options={toOptions(RISK_STATUS_LABELS)} />
      </Field>
      <div className="flex justify-end gap-2">
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? "…" : isEdit ? "Enregistrer" : "Ajouter le risque"}
        </Button>
      </div>
    </form>
  );
}
