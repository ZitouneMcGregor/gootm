"use client";

import * as React from "react";
import { useActionState } from "react";
import { useRouter } from "next/navigation";
import type { PortfolioPosition } from "@prisma/client";
import { createPosition, updatePosition } from "@/app/actions/portfolio";
import { Field } from "@/components/ui/Field";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { TickerSearch } from "@/components/shared/TickerSearch";
import { symbolsMatch } from "@/lib/symbols";
import type { ActionResult } from "@/lib/action-result";
import { useLanguage } from "@/components/i18n/LanguageProvider";

export interface CompanyOption {
  value: string;
  label: string;
  ticker: string | null;
}

export function PositionForm({
  position,
  defaults,
  companies,
  onDone,
}: {
  position?: PortfolioPosition;
  defaults?: { symbol?: string; name?: string; companyId?: string };
  companies: CompanyOption[];
  onDone?: () => void;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const { locale } = useLanguage();
  const copy = {
    fr: {
      updated: "Position mise à jour.",
      created: "Position ajoutée au portefeuille.",
      symbol: "Symbole",
      symbolHint: "Symbole Yahoo Finance — recherche par nom possible.",
      name: "Nom",
      quantity: "Quantité",
      averagePrice: "PRU",
      averagePriceHint: "Prix de revient unitaire, dans la devise de cotation.",
      buyFxRate: "Taux FX à l'achat vers EUR",
      buyFxRateHint:
        "Valeur d'une unité de devise en euros. Capturé automatiquement si le champ reste vide.",
      buyDate: "Date d'achat",
      linkedCompany: "Fiche entreprise liée",
      linkedHint: "Liée automatiquement si le ticker correspond.",
      none: "Aucune",
      note: "Note",
      notePlaceholder: "Contexte de l'achat, renforcements prévus…",
      saving: "Enregistrement…",
      save: "Enregistrer",
      add: "Ajouter la position",
    },
    en: {
      updated: "Position updated.",
      created: "Position added to portfolio.",
      symbol: "Symbol",
      symbolHint: "Yahoo Finance symbol — you can search by name.",
      name: "Name",
      quantity: "Quantity",
      averagePrice: "Average price",
      averagePriceHint: "Unit cost in the quoted currency.",
      buyFxRate: "Purchase FX rate to EUR",
      buyFxRateHint: "Euro value of one currency unit. Captured automatically when left empty.",
      buyDate: "Purchase date",
      linkedCompany: "Linked company record",
      linkedHint: "Linked automatically when the ticker matches.",
      none: "None",
      note: "Note",
      notePlaceholder: "Purchase context, planned additions…",
      saving: "Saving…",
      save: "Save",
      add: "Add position",
    },
    de: {
      updated: "Position aktualisiert.",
      created: "Position zum Portfolio hinzugefügt.",
      symbol: "Symbol",
      symbolHint: "Yahoo-Finance-Symbol — Suche nach Name möglich.",
      name: "Name",
      quantity: "Anzahl",
      averagePrice: "Einstandskurs",
      averagePriceHint: "Stückpreis in der Handelswährung.",
      buyFxRate: "FX-Kurs beim Kauf zu EUR",
      buyFxRateHint:
        "Eurowert einer Währungseinheit. Wird automatisch erfasst, wenn das Feld leer bleibt.",
      buyDate: "Kaufdatum",
      linkedCompany: "Verknüpftes Unternehmen",
      linkedHint: "Wird bei passendem Ticker automatisch verknüpft.",
      none: "Keine",
      note: "Notiz",
      notePlaceholder: "Kaufkontext, geplante Aufstockungen…",
      saving: "Wird gespeichert…",
      save: "Speichern",
      add: "Position hinzufügen",
    },
  }[locale];
  const isEdit = !!position;

  const [name, setName] = React.useState(position?.name ?? defaults?.name ?? "");
  const [companyId, setCompanyId] = React.useState(
    position?.companyId ?? defaults?.companyId ?? ""
  );

  const action = isEdit
    ? updatePosition.bind(null, position.id)
    : (createPosition as (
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
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field
          label={copy.symbol}
          htmlFor="pos-symbol"
          required
          error={fe?.symbol}
          hint={copy.symbolHint}
        >
          <TickerSearch
            id="pos-symbol"
            name="symbol"
            defaultValue={position?.symbol ?? defaults?.symbol ?? ""}
            autoFocus={!isEdit && !defaults?.symbol}
            onSelect={(r) => {
              setName(r.name);
              const match =
                companies.find(
                  (c) => c.ticker && c.ticker.toUpperCase() === r.symbol.toUpperCase()
                ) ?? companies.find((c) => symbolsMatch(c.ticker, r.symbol));
              if (match) setCompanyId(match.value);
            }}
          />
        </Field>
        <Field label={copy.name} htmlFor="pos-name" required error={fe?.name}>
          <Input
            id="pos-name"
            name="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Airbus SE"
          />
        </Field>
        <Field label={copy.quantity} htmlFor="pos-qty" required error={fe?.quantity}>
          <Input
            id="pos-qty"
            name="quantity"
            inputMode="decimal"
            defaultValue={position ? String(position.quantity) : ""}
            placeholder="10"
          />
        </Field>
        <Field
          label={copy.averagePrice}
          htmlFor="pos-price"
          required
          error={fe?.buyPrice}
          hint={copy.averagePriceHint}
        >
          <Input
            id="pos-price"
            name="buyPrice"
            inputMode="decimal"
            defaultValue={position ? String(position.buyPrice) : ""}
            placeholder="142,50"
          />
        </Field>
        <Field
          label={copy.buyFxRate}
          htmlFor="pos-fx-rate"
          error={fe?.buyFxRateToEur}
          hint={copy.buyFxRateHint}
        >
          <Input
            id="pos-fx-rate"
            name="buyFxRateToEur"
            inputMode="decimal"
            defaultValue={
              position?.buyFxRateToEur !== null && position?.buyFxRateToEur !== undefined
                ? String(position.buyFxRateToEur)
                : ""
            }
            placeholder="0,92"
          />
        </Field>
        <Field label={copy.buyDate} htmlFor="pos-date" error={fe?.buyDate}>
          <Input
            id="pos-date"
            name="buyDate"
            type="date"
            defaultValue={
              position?.buyDate ? new Date(position.buyDate).toISOString().slice(0, 10) : ""
            }
          />
        </Field>
        <Field label={copy.linkedCompany} htmlFor="pos-company" hint={copy.linkedHint}>
          <Select
            id="pos-company"
            name="companyId"
            value={companyId}
            onChange={(e) => setCompanyId(e.target.value)}
            placeholder={copy.none}
            options={companies.map(({ value, label }) => ({ value, label }))}
          />
        </Field>
      </div>
      <Field label={copy.note} htmlFor="pos-note" error={fe?.note}>
        <Textarea
          id="pos-note"
          name="note"
          defaultValue={position?.note ?? ""}
          rows={2}
          placeholder={copy.notePlaceholder}
        />
      </Field>
      <div className="flex justify-end gap-2 pt-1">
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? copy.saving : isEdit ? copy.save : copy.add}
        </Button>
      </div>
    </form>
  );
}
