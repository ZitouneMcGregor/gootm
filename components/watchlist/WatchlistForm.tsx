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
      toast(isEdit ? "Élément mis à jour." : "Ajouté à la liste de suivi.");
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
          label="Symbole"
          htmlFor="wl-symbol"
          required
          error={fe?.symbol}
          hint="Symbole Yahoo Finance — recherche par nom possible."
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
        <Field label="Nom" htmlFor="wl-name" required error={fe?.name}>
          <Input
            id="wl-name"
            name="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Airbus SE"
          />
        </Field>
        <Field
          label="Objectif de cours"
          htmlFor="wl-target"
          error={fe?.targetPrice}
          hint="Optionnel, dans la devise de cotation."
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
          label="Fiche entreprise liée"
          htmlFor="wl-company"
          hint="Liée automatiquement si le ticker correspond."
        >
          <Select
            id="wl-company"
            name="companyId"
            value={companyId}
            onChange={(e) => setCompanyId(e.target.value)}
            placeholder="Aucune"
            options={companies.map(({ value, label }) => ({ value, label }))}
          />
        </Field>
      </div>
      <Field label="Note" htmlFor="wl-note" error={fe?.note}>
        <Textarea
          id="wl-note"
          name="note"
          defaultValue={item?.note ?? ""}
          rows={2}
          placeholder="Pourquoi cette valeur est à suivre, niveau d'achat visé…"
        />
      </Field>
      <div className="flex justify-end gap-2 pt-1">
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? "Enregistrement…" : isEdit ? "Enregistrer" : "Ajouter au suivi"}
        </Button>
      </div>
    </form>
  );
}
