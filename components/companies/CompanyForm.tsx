"use client";

import * as React from "react";
import { useActionState } from "react";
import { useRouter } from "next/navigation";
import type { Company } from "@prisma/client";
import { createCompany, updateCompany } from "@/app/actions/company";
import { Field } from "@/components/ui/Field";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { TickerSearch } from "@/components/shared/TickerSearch";
import { COMPANY_STATUS_LABELS, CONVICTION_LABELS, toOptions } from "@/lib/labels";
import type { ActionResult } from "@/lib/action-result";

export function CompanyForm({
  company,
  onDone,
}: {
  company?: Company;
  onDone?: (id: string) => void;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const isEdit = !!company;

  const action = isEdit
    ? updateCompany.bind(null, company.id)
    : (createCompany as (
        prev: ActionResult<{ id: string }> | null,
        fd: FormData
      ) => Promise<ActionResult<{ id: string }>>);

  const [state, formAction, pending] = useActionState<
    ActionResult<{ id: string }> | null,
    FormData
  >(action, null);

  React.useEffect(() => {
    if (state?.ok) {
      toast(isEdit ? "Entreprise mise à jour." : "Entreprise créée.");
      if (onDone) onDone(state.data.id);
      else router.push(`/companies/${state.data.id}`);
      router.refresh();
    } else if (state && !state.ok) {
      toast(state.error, "error");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  const fieldErrors = state && !state.ok ? state.fieldErrors : undefined;

  return (
    <form action={formAction} className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field
          label="Nom"
          htmlFor="name"
          required
          error={fieldErrors?.name}
          className="sm:col-span-2"
        >
          <Input
            id="name"
            name="name"
            defaultValue={company?.name}
            autoFocus
            placeholder="NVIDIA"
          />
        </Field>
        <Field
          label="Ticker"
          htmlFor="ticker"
          error={fieldErrors?.ticker}
          hint="Symbole Yahoo Finance (ex. NVDA, AIR.PA) — sert à afficher le cours."
        >
          <TickerSearch id="ticker" name="ticker" defaultValue={company?.ticker ?? ""} />
        </Field>
        <Field label="Pays" htmlFor="country" error={fieldErrors?.country}>
          <Input
            id="country"
            name="country"
            defaultValue={company?.country ?? ""}
            placeholder="États-Unis"
          />
        </Field>
        <Field label="Éligibilité PEA" htmlFor="peaEligible" error={fieldErrors?.peaEligible}>
          <Select
            id="peaEligible"
            name="peaEligible"
            defaultValue={
              company?.peaEligible === true ? "true" : company?.peaEligible === false ? "false" : ""
            }
            options={[
              { value: "", label: "À renseigner" },
              { value: "true", label: "Éligible PEA" },
              { value: "false", label: "Non éligible PEA" },
            ]}
          />
        </Field>
        <Field label="Secteur" htmlFor="sector" error={fieldErrors?.sector}>
          <Input
            id="sector"
            name="sector"
            defaultValue={company?.sector ?? ""}
            placeholder="Semi-conducteurs"
          />
        </Field>
        <Field label="Site officiel" htmlFor="website" error={fieldErrors?.website}>
          <Input
            id="website"
            name="website"
            defaultValue={company?.website ?? ""}
            placeholder="https://…"
            inputMode="url"
          />
        </Field>
      </div>

      <Field label="Description courte" htmlFor="description" error={fieldErrors?.description}>
        <Textarea
          id="description"
          name="description"
          defaultValue={company?.description ?? ""}
          rows={2}
          placeholder="En une phrase, que fait cette entreprise ?"
        />
      </Field>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Statut" htmlFor="status">
          <Select
            id="status"
            name="status"
            defaultValue={company?.status ?? "A_DECOUVRIR"}
            options={toOptions(COMPANY_STATUS_LABELS)}
          />
        </Field>
        <Field label="Conviction" htmlFor="conviction">
          <Select
            id="conviction"
            name="conviction"
            defaultValue={company?.conviction ?? "NON_DEFINIE"}
            options={toOptions(CONVICTION_LABELS)}
          />
        </Field>
      </div>

      <div className="flex justify-end gap-2 pt-1">
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? "Enregistrement…" : isEdit ? "Enregistrer" : "Créer l'entreprise"}
        </Button>
      </div>
    </form>
  );
}
