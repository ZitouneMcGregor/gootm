"use client";

import * as React from "react";
import { useActionState } from "react";
import { useRouter } from "next/navigation";
import type { CompanyView } from "@/lib/company-view";
import { createCompany, updateCompany } from "@/app/actions/company";
import { Field } from "@/components/ui/Field";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { TickerSearch } from "@/components/shared/TickerSearch";
import type { ActionResult } from "@/lib/action-result";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { companyStatusLabels, convictionLabels } from "@/components/i18n/domainLabels";

export function CompanyForm({
  company,
  onDone,
}: {
  company?: CompanyView;
  onDone?: (id: string) => void;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const { locale } = useLanguage();
  const copy = {
    fr: {
      updated: "Entreprise mise à jour.",
      created: "Entreprise créée.",
      name: "Nom",
      ticker: "Ticker",
      tickerHint: "Symbole Yahoo Finance (ex. NVDA, AIR.PA) — sert à afficher le cours.",
      country: "Pays",
      countryExample: "États-Unis",
      pea: "Éligibilité PEA",
      unknown: "À renseigner",
      eligible: "Éligible PEA",
      notEligible: "Non éligible PEA",
      sector: "Secteur",
      sectorExample: "Semi-conducteurs",
      website: "Site officiel",
      description: "Description courte",
      descriptionPlaceholder: "En une phrase, que fait cette entreprise ?",
      status: "Statut",
      conviction: "Conviction",
      saving: "Enregistrement…",
      save: "Enregistrer",
      create: "Créer l'entreprise",
    },
    en: {
      updated: "Company updated.",
      created: "Company created.",
      name: "Name",
      ticker: "Ticker",
      tickerHint: "Yahoo Finance symbol (e.g. NVDA, AIR.PA) — used to display the price.",
      country: "Country",
      countryExample: "United States",
      pea: "PEA eligibility",
      unknown: "Not set",
      eligible: "PEA eligible",
      notEligible: "Not PEA eligible",
      sector: "Sector",
      sectorExample: "Semiconductors",
      website: "Official website",
      description: "Short description",
      descriptionPlaceholder: "In one sentence, what does this company do?",
      status: "Status",
      conviction: "Conviction",
      saving: "Saving…",
      save: "Save",
      create: "Create company",
    },
    de: {
      updated: "Unternehmen aktualisiert.",
      created: "Unternehmen erstellt.",
      name: "Name",
      ticker: "Ticker",
      tickerHint: "Yahoo-Finance-Symbol (z. B. NVDA, AIR.PA) — wird zur Kursanzeige verwendet.",
      country: "Land",
      countryExample: "Deutschland",
      pea: "PEA-Eignung",
      unknown: "Nicht angegeben",
      eligible: "PEA-geeignet",
      notEligible: "Nicht PEA-geeignet",
      sector: "Sektor",
      sectorExample: "Halbleiter",
      website: "Offizielle Website",
      description: "Kurzbeschreibung",
      descriptionPlaceholder: "Was macht dieses Unternehmen in einem Satz?",
      status: "Status",
      conviction: "Überzeugung",
      saving: "Wird gespeichert…",
      save: "Speichern",
      create: "Unternehmen erstellen",
    },
  }[locale];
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
      toast(isEdit ? copy.updated : copy.created);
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
          label={copy.name}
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
          label={copy.ticker}
          htmlFor="ticker"
          error={fieldErrors?.ticker}
          hint={copy.tickerHint}
        >
          <TickerSearch id="ticker" name="ticker" defaultValue={company?.ticker ?? ""} />
        </Field>
        <Field label={copy.country} htmlFor="country" error={fieldErrors?.country}>
          <Input
            id="country"
            name="country"
            defaultValue={company?.country ?? ""}
            placeholder={copy.countryExample}
          />
        </Field>
        <Field label={copy.pea} htmlFor="peaEligible" error={fieldErrors?.peaEligible}>
          <Select
            id="peaEligible"
            name="peaEligible"
            defaultValue={
              company?.peaEligible === true ? "true" : company?.peaEligible === false ? "false" : ""
            }
            options={[
              { value: "", label: copy.unknown },
              { value: "true", label: copy.eligible },
              { value: "false", label: copy.notEligible },
            ]}
          />
        </Field>
        <Field label={copy.sector} htmlFor="sector" error={fieldErrors?.sector}>
          <Input
            id="sector"
            name="sector"
            defaultValue={company?.sector ?? ""}
            placeholder={copy.sectorExample}
          />
        </Field>
        <Field label={copy.website} htmlFor="website" error={fieldErrors?.website}>
          <Input
            id="website"
            name="website"
            defaultValue={company?.website ?? ""}
            placeholder="https://…"
            inputMode="url"
          />
        </Field>
      </div>

      <Field label={copy.description} htmlFor="description" error={fieldErrors?.description}>
        <Textarea
          id="description"
          name="description"
          defaultValue={company?.description ?? ""}
          rows={2}
          placeholder={copy.descriptionPlaceholder}
        />
      </Field>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label={copy.status} htmlFor="status">
          <Select
            id="status"
            name="status"
            defaultValue={company?.status ?? "A_DECOUVRIR"}
            options={Object.entries(companyStatusLabels[locale]).map(([value, label]) => ({
              value,
              label,
            }))}
          />
        </Field>
        <Field label={copy.conviction} htmlFor="conviction">
          <Select
            id="conviction"
            name="conviction"
            defaultValue={company?.conviction ?? "NON_DEFINIE"}
            options={Object.entries(convictionLabels[locale]).map(([value, label]) => ({
              value,
              label,
            }))}
          />
        </Field>
      </div>

      <div className="flex justify-end gap-2 pt-1">
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? copy.saving : isEdit ? copy.save : copy.create}
        </Button>
      </div>
    </form>
  );
}
