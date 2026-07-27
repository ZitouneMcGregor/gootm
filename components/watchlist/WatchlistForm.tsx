"use client";

import * as React from "react";
import { useActionState } from "react";
import { useRouter } from "next/navigation";
import type { WatchlistItem } from "@prisma/client";
import { createWatchlistItem, updateWatchlistItem } from "@/app/actions/watchlist";
import { Field } from "@/components/ui/Field";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { TickerSearch } from "@/components/shared/TickerSearch";
import type { CompanyOption } from "@/components/portfolio/PositionForm";
import { symbolsMatch } from "@/lib/symbols";
import type { ActionResult } from "@/lib/action-result";
import { useLanguage } from "@/components/i18n/LanguageProvider";

export function WatchlistForm({
  item,
  defaults,
  companies,
  onDone,
}: {
  item?: WatchlistItem;
  defaults?: { symbol?: string; name?: string; companyId?: string };
  companies: CompanyOption[];
  onDone?: () => void;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const { locale } = useLanguage();
  const copy = {
    fr: {
      updated: "Élément mis à jour.",
      created: "Ajouté à la liste de suivi.",
      symbol: "Symbole",
      symbolHint: "Symbole Yahoo Finance — recherche par nom possible.",
      name: "Nom",
      target: "Objectif de cours",
      targetHint: "Optionnel, dans la devise de cotation.",
      entryLow: "Zone d'entrée basse",
      entryHigh: "Zone d'entrée haute",
      entryHint: "Bornes optionnelles dans la devise de cotation.",
      catalyst: "Catalyseur",
      catalystPlaceholder: "Événement susceptible de débloquer la thèse…",
      invalidation: "Invalidation",
      invalidationPlaceholder: "Fait observable qui retire la valeur de la liste…",
      reviewAt: "Prochaine revue",
      priority: "Priorité",
      priorityHint: "0 = standard, valeur supérieure = plus prioritaire.",
      linkedCompany: "Fiche entreprise liée",
      linkedHint: "Liée automatiquement si le ticker correspond.",
      none: "Aucune",
      note: "Note",
      notePlaceholder: "Pourquoi cette valeur est à suivre, niveau d'achat visé…",
      saving: "Enregistrement…",
      save: "Enregistrer",
      add: "Ajouter au suivi",
    },
    en: {
      updated: "Item updated.",
      created: "Added to watchlist.",
      symbol: "Symbol",
      symbolHint: "Yahoo Finance symbol — you can search by name.",
      name: "Name",
      target: "Target price",
      targetHint: "Optional, in the quoted currency.",
      entryLow: "Entry zone low",
      entryHigh: "Entry zone high",
      entryHint: "Optional bounds in the quoted currency.",
      catalyst: "Catalyst",
      catalystPlaceholder: "Event that could unlock the thesis…",
      invalidation: "Invalidation",
      invalidationPlaceholder: "Observable fact that would remove it from the list…",
      reviewAt: "Next review",
      priority: "Priority",
      priorityHint: "0 = standard, higher values = higher priority.",
      linkedCompany: "Linked company record",
      linkedHint: "Linked automatically when the ticker matches.",
      none: "None",
      note: "Note",
      notePlaceholder: "Why this security is worth watching, desired entry level…",
      saving: "Saving…",
      save: "Save",
      add: "Add to watchlist",
    },
    de: {
      updated: "Eintrag aktualisiert.",
      created: "Zur Beobachtungsliste hinzugefügt.",
      symbol: "Symbol",
      symbolHint: "Yahoo-Finance-Symbol — Suche nach Name möglich.",
      name: "Name",
      target: "Kursziel",
      targetHint: "Optional, in der Handelswährung.",
      entryLow: "Einstiegszone unten",
      entryHigh: "Einstiegszone oben",
      entryHint: "Optionale Grenzen in der Handelswährung.",
      catalyst: "Katalysator",
      catalystPlaceholder: "Ereignis, das die These auslösen könnte…",
      invalidation: "Widerlegung",
      invalidationPlaceholder: "Beobachtbarer Fakt, der den Wert von der Liste nimmt…",
      reviewAt: "Nächste Prüfung",
      priority: "Priorität",
      priorityHint: "0 = Standard, höhere Werte = höhere Priorität.",
      linkedCompany: "Verknüpftes Unternehmen",
      linkedHint: "Wird bei passendem Ticker automatisch verknüpft.",
      none: "Keine",
      note: "Notiz",
      notePlaceholder: "Warum dieser Wert beobachtet wird, gewünschter Einstiegskurs…",
      saving: "Wird gespeichert…",
      save: "Speichern",
      add: "Zur Beobachtung hinzufügen",
    },
  }[locale];
  const isEdit = !!item;

  const [name, setName] = React.useState(item?.name ?? defaults?.name ?? "");
  const [companyId, setCompanyId] = React.useState(item?.companyId ?? defaults?.companyId ?? "");

  const action = isEdit
    ? updateWatchlistItem.bind(null, item.id)
    : (createWatchlistItem as (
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
          htmlFor="wl-symbol"
          required
          error={fe?.symbol}
          hint={copy.symbolHint}
        >
          <TickerSearch
            id="wl-symbol"
            name="symbol"
            defaultValue={item?.symbol ?? defaults?.symbol ?? ""}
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
        <Field label={copy.name} htmlFor="wl-name" required error={fe?.name}>
          <Input
            id="wl-name"
            name="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Airbus SE"
          />
        </Field>
        <Field
          label={copy.target}
          htmlFor="wl-target"
          error={fe?.targetPrice}
          hint={copy.targetHint}
        >
          <Input
            id="wl-target"
            name="targetPrice"
            inputMode="decimal"
            defaultValue={item?.targetPrice ? String(item.targetPrice) : ""}
            placeholder="150"
          />
        </Field>
        <Field
          label={copy.entryLow}
          htmlFor="wl-entry-low"
          error={fe?.entryPriceLow}
          hint={copy.entryHint}
        >
          <Input
            id="wl-entry-low"
            name="entryPriceLow"
            inputMode="decimal"
            defaultValue={item?.entryPriceLow != null ? String(item.entryPriceLow) : ""}
            placeholder="120"
          />
        </Field>
        <Field
          label={copy.entryHigh}
          htmlFor="wl-entry-high"
          error={fe?.entryPriceHigh}
          hint={copy.entryHint}
        >
          <Input
            id="wl-entry-high"
            name="entryPriceHigh"
            inputMode="decimal"
            defaultValue={item?.entryPriceHigh != null ? String(item.entryPriceHigh) : ""}
            placeholder="130"
          />
        </Field>
        <Field label={copy.reviewAt} htmlFor="wl-review" error={fe?.reviewAt}>
          <Input
            id="wl-review"
            name="reviewAt"
            type="date"
            defaultValue={item?.reviewAt ? new Date(item.reviewAt).toISOString().slice(0, 10) : ""}
          />
        </Field>
        <Field
          label={copy.priority}
          htmlFor="wl-priority"
          error={fe?.priority}
          hint={copy.priorityHint}
        >
          <Input
            id="wl-priority"
            name="priority"
            type="number"
            min={0}
            max={100}
            step={1}
            defaultValue={item?.priority ?? 0}
          />
        </Field>
        <Field label={copy.linkedCompany} htmlFor="wl-company" hint={copy.linkedHint}>
          <Select
            id="wl-company"
            name="companyId"
            value={companyId}
            onChange={(e) => setCompanyId(e.target.value)}
            placeholder={copy.none}
            options={companies.map(({ value, label }) => ({ value, label }))}
          />
        </Field>
      </div>
      <Field label={copy.catalyst} htmlFor="wl-catalyst" error={fe?.catalyst}>
        <Textarea
          id="wl-catalyst"
          name="catalyst"
          defaultValue={item?.catalyst ?? ""}
          rows={2}
          placeholder={copy.catalystPlaceholder}
        />
      </Field>
      <Field label={copy.invalidation} htmlFor="wl-invalidation" error={fe?.invalidation}>
        <Textarea
          id="wl-invalidation"
          name="invalidation"
          defaultValue={item?.invalidation ?? ""}
          rows={2}
          placeholder={copy.invalidationPlaceholder}
        />
      </Field>
      <Field label={copy.note} htmlFor="wl-note" error={fe?.note}>
        <Textarea
          id="wl-note"
          name="note"
          defaultValue={item?.note ?? ""}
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
