"use client";

import * as React from "react";
import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { History, Pencil, Plus, Scale, Trash2 } from "lucide-react";
import {
  createDecisionEntry,
  deleteDecisionEntry,
  updateDecisionEntry,
} from "@/app/actions/decision";
import { useLanguage, type Locale } from "@/components/i18n/LanguageProvider";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { EmptyState } from "@/components/shared/EmptyState";
import { MarkdownPreview } from "@/components/shared/MarkdownPreview";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Field } from "@/components/ui/Field";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { useToast } from "@/components/ui/Toast";
import type { ActionResult } from "@/lib/action-result";

export type DecisionActionValue = "BUY" | "HOLD" | "SELL" | "REJECT";
export type DecisionConvictionValue = "NON_DEFINIE" | "FAIBLE" | "MOYENNE" | "FORTE";

export interface DecisionJournalEntry {
  id: string;
  action: DecisionActionValue;
  date: Date | string;
  price: number | null;
  conviction: DecisionConvictionValue;
  fairValueLow: number | null;
  fairValueHigh: number | null;
  rationale: string;
  invalidants: string | null;
  thesisSnapshot: string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
}

const COPY = {
  fr: {
    title: "Journal de décisions",
    description:
      "Une trace datée de chaque décision, de sa valorisation et des éléments qui pourraient l'invalider.",
    add: "Consigner une décision",
    emptyTitle: "Aucune décision consignée",
    emptyDescription:
      "Documente le raisonnement au moment où il est encore frais pour pouvoir l'évaluer sans réécrire l'histoire.",
    createTitle: "Nouvelle décision",
    editTitle: "Modifier la décision",
    dialogDescription: "Capture le contexte connu à cette date, indépendamment du cours futur.",
    action: "Décision",
    date: "Date",
    price: "Prix constaté",
    priceHint: "Optionnel, dans la devise de cotation.",
    conviction: "Conviction",
    fairValueLow: "Valeur intrinsèque basse",
    fairValueHigh: "Valeur intrinsèque haute",
    rationale: "Justification",
    rationalePlaceholder: "Pourquoi cette décision est rationnelle aujourd'hui…",
    invalidants: "Invalidants",
    invalidantsHint: "Faits observables qui imposeraient de revoir la décision.",
    invalidantsPlaceholder: "Perte du client principal, marge sous…, changement réglementaire…",
    thesisSnapshot: "Snapshot de la thèse",
    thesisHint:
      "Si ce champ reste vide à la création, la thèse d'investissement actuelle est capturée automatiquement.",
    thesisPlaceholder: "Résumé de la thèse au moment de la décision…",
    save: "Enregistrer",
    saving: "Enregistrement…",
    created: "Décision consignée.",
    updated: "Décision mise à jour.",
    deleted: "Décision supprimée.",
    deleteTitle: "Supprimer cette décision ?",
    deleteDescription:
      "Cette entrée fait partie de l'historique de raisonnement. Sa suppression est définitive.",
    fairValue: "Valeur estimée",
    thesisAtDecision: "Thèse au moment de la décision",
    noConviction: "Non définie",
  },
  en: {
    title: "Decision journal",
    description:
      "A dated record of every decision, its valuation and the facts that could invalidate it.",
    add: "Record a decision",
    emptyTitle: "No decision recorded",
    emptyDescription:
      "Document the reasoning while it is fresh so it can be reviewed without rewriting history.",
    createTitle: "New decision",
    editTitle: "Edit decision",
    dialogDescription: "Capture what was known on that date, independently of future price action.",
    action: "Decision",
    date: "Date",
    price: "Observed price",
    priceHint: "Optional, in the quoted currency.",
    conviction: "Conviction",
    fairValueLow: "Low fair value",
    fairValueHigh: "High fair value",
    rationale: "Rationale",
    rationalePlaceholder: "Why this decision is rational today…",
    invalidants: "Invalidation criteria",
    invalidantsHint: "Observable facts that would require revisiting the decision.",
    invalidantsPlaceholder: "Loss of a key customer, margin below…, regulatory change…",
    thesisSnapshot: "Thesis snapshot",
    thesisHint:
      "When left empty on creation, the current investment thesis is captured automatically.",
    thesisPlaceholder: "Summary of the thesis at the time of the decision…",
    save: "Save",
    saving: "Saving…",
    created: "Decision recorded.",
    updated: "Decision updated.",
    deleted: "Decision deleted.",
    deleteTitle: "Delete this decision?",
    deleteDescription: "This entry is part of the reasoning history. Deletion cannot be undone.",
    fairValue: "Estimated value",
    thesisAtDecision: "Thesis at the time of the decision",
    noConviction: "Not defined",
  },
  de: {
    title: "Entscheidungsjournal",
    description:
      "Eine datierte Historie jeder Entscheidung, ihrer Bewertung und möglicher Widerlegungskriterien.",
    add: "Entscheidung erfassen",
    emptyTitle: "Keine Entscheidung erfasst",
    emptyDescription:
      "Halte die Begründung zeitnah fest, damit sie später ohne Rückschaufehler geprüft werden kann.",
    createTitle: "Neue Entscheidung",
    editTitle: "Entscheidung bearbeiten",
    dialogDescription:
      "Erfasst den damaligen Wissensstand, unabhängig von der späteren Kursentwicklung.",
    action: "Entscheidung",
    date: "Datum",
    price: "Beobachteter Kurs",
    priceHint: "Optional, in der Handelswährung.",
    conviction: "Überzeugung",
    fairValueLow: "Unterer fairer Wert",
    fairValueHigh: "Oberer fairer Wert",
    rationale: "Begründung",
    rationalePlaceholder: "Warum diese Entscheidung heute rational ist…",
    invalidants: "Widerlegungskriterien",
    invalidantsHint: "Beobachtbare Fakten, die eine Neubewertung erzwingen.",
    invalidantsPlaceholder: "Verlust eines Großkunden, Marge unter…, regulatorische Änderung…",
    thesisSnapshot: "Snapshot der These",
    thesisHint:
      "Bleibt das Feld bei der Erstellung leer, wird die aktuelle Investmentthese automatisch erfasst.",
    thesisPlaceholder: "Zusammenfassung der These zum Entscheidungszeitpunkt…",
    save: "Speichern",
    saving: "Wird gespeichert…",
    created: "Entscheidung erfasst.",
    updated: "Entscheidung aktualisiert.",
    deleted: "Entscheidung gelöscht.",
    deleteTitle: "Diese Entscheidung löschen?",
    deleteDescription:
      "Dieser Eintrag gehört zur Begründungshistorie. Das Löschen kann nicht rückgängig gemacht werden.",
    fairValue: "Geschätzter Wert",
    thesisAtDecision: "These zum Entscheidungszeitpunkt",
    noConviction: "Nicht definiert",
  },
} as const;

const ACTION_LABELS: Record<Locale, Record<DecisionActionValue, string>> = {
  fr: { BUY: "Acheter", HOLD: "Conserver", SELL: "Vendre", REJECT: "Rejeter" },
  en: { BUY: "Buy", HOLD: "Hold", SELL: "Sell", REJECT: "Reject" },
  de: { BUY: "Kaufen", HOLD: "Halten", SELL: "Verkaufen", REJECT: "Verwerfen" },
};

const CONVICTION_LABELS: Record<Locale, Record<DecisionConvictionValue, string>> = {
  fr: {
    NON_DEFINIE: "Non définie",
    FAIBLE: "Faible",
    MOYENNE: "Moyenne",
    FORTE: "Forte",
  },
  en: { NON_DEFINIE: "Not defined", FAIBLE: "Low", MOYENNE: "Medium", FORTE: "High" },
  de: {
    NON_DEFINIE: "Nicht definiert",
    FAIBLE: "Niedrig",
    MOYENNE: "Mittel",
    FORTE: "Hoch",
  },
};

function actionTone(action: DecisionActionValue): BadgeTone {
  if (action === "BUY") return "positive";
  if (action === "HOLD") return "accent";
  if (action === "SELL" || action === "REJECT") return "negative";
  return "neutral";
}

function localDateInputValue(value?: Date | string): string {
  if (value) return new Date(value).toISOString().slice(0, 10);
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

function formatDate(value: Date | string, locale: Locale): string {
  return new Intl.DateTimeFormat({ fr: "fr-FR", en: "en-US", de: "de-DE" }[locale], {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(new Date(value));
}

function formatNumber(value: number, locale: Locale): string {
  return new Intl.NumberFormat({ fr: "fr-FR", en: "en-US", de: "de-DE" }[locale], {
    maximumFractionDigits: 2,
  }).format(value);
}

function numericDefault(value: number | null): string {
  return value === null ? "" : String(value);
}

function DecisionForm({
  companyId,
  entry,
  onDone,
}: {
  companyId: string;
  entry?: DecisionJournalEntry;
  onDone: () => void;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const { locale } = useLanguage();
  const copy = COPY[locale];
  const isEdit = entry !== undefined;
  const action = isEdit
    ? updateDecisionEntry.bind(null, entry.id)
    : (createDecisionEntry as (
        previous: ActionResult<{ id: string }> | null,
        formData: FormData
      ) => Promise<ActionResult<{ id: string }>>);
  const [state, formAction, pending] = useActionState<
    ActionResult<{ id: string }> | null,
    FormData
  >(action, null);

  React.useEffect(() => {
    if (state?.ok) {
      toast(isEdit ? copy.updated : copy.created);
      onDone();
      router.refresh();
    } else if (state && !state.ok) {
      toast(state.error, "error");
    }
  }, [copy, isEdit, onDone, router, state, toast]);

  const fieldErrors = state && !state.ok ? state.fieldErrors : undefined;

  return (
    <form action={formAction} className="space-y-5">
      <input type="hidden" name="companyId" value={companyId} />

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={copy.action} htmlFor="decision-action" required error={fieldErrors?.action}>
          <Select
            id="decision-action"
            name="action"
            defaultValue={entry?.action ?? "HOLD"}
            options={Object.entries(ACTION_LABELS[locale]).map(([value, label]) => ({
              value,
              label,
            }))}
          />
        </Field>
        <Field label={copy.date} htmlFor="decision-date" required error={fieldErrors?.date}>
          <Input
            id="decision-date"
            name="date"
            type="date"
            defaultValue={localDateInputValue(entry?.date)}
          />
        </Field>
        <Field
          label={copy.price}
          htmlFor="decision-price"
          hint={copy.priceHint}
          error={fieldErrors?.price}
        >
          <Input
            id="decision-price"
            name="price"
            inputMode="decimal"
            defaultValue={entry ? numericDefault(entry.price) : ""}
            placeholder="142,50"
          />
        </Field>
        <Field
          label={copy.conviction}
          htmlFor="decision-conviction"
          error={fieldErrors?.conviction}
        >
          <Select
            id="decision-conviction"
            name="conviction"
            defaultValue={entry?.conviction ?? "NON_DEFINIE"}
            options={Object.entries(CONVICTION_LABELS[locale]).map(([value, label]) => ({
              value,
              label,
            }))}
          />
        </Field>
        <Field
          label={copy.fairValueLow}
          htmlFor="decision-value-low"
          error={fieldErrors?.fairValueLow}
        >
          <Input
            id="decision-value-low"
            name="fairValueLow"
            inputMode="decimal"
            defaultValue={entry ? numericDefault(entry.fairValueLow) : ""}
          />
        </Field>
        <Field
          label={copy.fairValueHigh}
          htmlFor="decision-value-high"
          error={fieldErrors?.fairValueHigh}
        >
          <Input
            id="decision-value-high"
            name="fairValueHigh"
            inputMode="decimal"
            defaultValue={entry ? numericDefault(entry.fairValueHigh) : ""}
          />
        </Field>
      </div>

      <Field
        label={copy.rationale}
        htmlFor="decision-rationale"
        required
        error={fieldErrors?.rationale}
      >
        <Textarea
          id="decision-rationale"
          name="rationale"
          rows={5}
          defaultValue={entry?.rationale ?? ""}
          placeholder={copy.rationalePlaceholder}
        />
      </Field>

      <Field
        label={copy.invalidants}
        htmlFor="decision-invalidants"
        hint={copy.invalidantsHint}
        error={fieldErrors?.invalidants}
      >
        <Textarea
          id="decision-invalidants"
          name="invalidants"
          rows={3}
          defaultValue={entry?.invalidants ?? ""}
          placeholder={copy.invalidantsPlaceholder}
        />
      </Field>

      <Field
        label={copy.thesisSnapshot}
        htmlFor="decision-thesis"
        hint={copy.thesisHint}
        error={fieldErrors?.thesisSnapshot}
      >
        <Textarea
          id="decision-thesis"
          name="thesisSnapshot"
          rows={5}
          defaultValue={entry?.thesisSnapshot ?? ""}
          placeholder={copy.thesisPlaceholder}
        />
      </Field>

      <div className="flex justify-end pt-1">
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? copy.saving : copy.save}
        </Button>
      </div>
    </form>
  );
}

export function DecisionJournal({
  companyId,
  entries,
}: {
  companyId: string;
  entries: DecisionJournalEntry[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const { locale } = useLanguage();
  const copy = COPY[locale];
  const [adding, setAdding] = React.useState(false);
  const [editing, setEditing] = React.useState<DecisionJournalEntry | null>(null);
  const [toDelete, setToDelete] = React.useState<DecisionJournalEntry | null>(null);

  return (
    <section className="space-y-4" aria-labelledby="decision-journal-title">
      <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="max-w-2xl">
          <div className="flex items-center gap-2">
            <Scale size={17} className="text-accent" aria-hidden="true" />
            <h3 id="decision-journal-title" className="text-base font-semibold text-text">
              {copy.title}
            </h3>
          </div>
          <p className="mt-1 text-sm leading-relaxed text-text-muted">{copy.description}</p>
        </div>
        <Button size="sm" variant="secondary" className="shrink-0" onClick={() => setAdding(true)}>
          <Plus size={14} aria-hidden="true" />
          {copy.add}
        </Button>
      </div>

      {entries.length === 0 ? (
        <EmptyState
          icon={History}
          title={copy.emptyTitle}
          description={copy.emptyDescription}
          action={
            <Button size="sm" variant="secondary" onClick={() => setAdding(true)}>
              <Plus size={14} aria-hidden="true" />
              {copy.add}
            </Button>
          }
        />
      ) : (
        <ol className="relative space-y-4 border-l border-border-strong pl-5">
          {entries.map((entry) => {
            const hasValuation =
              entry.price !== null || entry.fairValueLow !== null || entry.fairValueHigh !== null;
            const fairValue =
              entry.fairValueLow !== null && entry.fairValueHigh !== null
                ? `${formatNumber(entry.fairValueLow, locale)} – ${formatNumber(
                    entry.fairValueHigh,
                    locale
                  )}`
                : entry.fairValueLow !== null
                  ? `≥ ${formatNumber(entry.fairValueLow, locale)}`
                  : entry.fairValueHigh !== null
                    ? `≤ ${formatNumber(entry.fairValueHigh, locale)}`
                    : null;

            return (
              <li
                key={entry.id}
                className="relative rounded-xl border border-border bg-surface px-4 py-4 shadow-card"
              >
                <span
                  className="absolute -left-[1.72rem] top-5 h-2.5 w-2.5 rounded-full border-2 border-bg bg-accent"
                  aria-hidden="true"
                />
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <Badge tone={actionTone(entry.action)}>
                      {ACTION_LABELS[locale][entry.action]}
                    </Badge>
                    <time
                      className="text-sm font-medium text-text"
                      dateTime={new Date(entry.date).toISOString()}
                    >
                      {formatDate(entry.date, locale)}
                    </time>
                    <span className="text-xs text-text-faint">
                      {copy.conviction}: {CONVICTION_LABELS[locale][entry.conviction]}
                    </span>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <button
                      type="button"
                      onClick={() => setEditing(entry)}
                      className="rounded-md p-1.5 text-text-faint transition-colors hover:bg-surface-2 hover:text-text"
                      aria-label={copy.editTitle}
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setToDelete(entry)}
                      className="rounded-md p-1.5 text-text-faint transition-colors hover:bg-negative-soft hover:text-negative"
                      aria-label={copy.deleteTitle}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                {hasValuation && (
                  <dl className="mt-4 grid gap-2 sm:grid-cols-2">
                    {entry.price !== null && (
                      <div className="rounded-lg border border-border/80 bg-surface-2/55 px-3 py-2">
                        <dt className="text-[11px] font-medium uppercase tracking-wide text-text-faint">
                          {copy.price}
                        </dt>
                        <dd className="mt-0.5 text-sm font-semibold tabular-nums text-text">
                          {formatNumber(entry.price, locale)}
                        </dd>
                      </div>
                    )}
                    {fairValue && (
                      <div className="rounded-lg border border-border/80 bg-surface-2/55 px-3 py-2">
                        <dt className="text-[11px] font-medium uppercase tracking-wide text-text-faint">
                          {copy.fairValue}
                        </dt>
                        <dd className="mt-0.5 text-sm font-semibold tabular-nums text-text">
                          {fairValue}
                        </dd>
                      </div>
                    )}
                  </dl>
                )}

                <div className="mt-4">
                  <h4 className="text-xs font-semibold uppercase tracking-wide text-text-faint">
                    {copy.rationale}
                  </h4>
                  <MarkdownPreview content={entry.rationale} className="mt-1.5 text-sm" />
                </div>

                {entry.invalidants && (
                  <div className="mt-4 border-l-2 border-negative/45 pl-3">
                    <h4 className="text-xs font-semibold uppercase tracking-wide text-negative">
                      {copy.invalidants}
                    </h4>
                    <MarkdownPreview content={entry.invalidants} className="mt-1.5 text-sm" />
                  </div>
                )}

                {entry.thesisSnapshot && (
                  <details className="mt-4 rounded-lg border border-border/80 bg-surface-2/35">
                    <summary className="cursor-pointer px-3 py-2 text-xs font-medium text-text-muted hover:text-text">
                      {copy.thesisAtDecision}
                    </summary>
                    <div className="border-t border-border/80 px-3 py-3">
                      <MarkdownPreview content={entry.thesisSnapshot} className="text-sm" />
                    </div>
                  </details>
                )}
              </li>
            );
          })}
        </ol>
      )}

      <Dialog
        open={adding}
        onClose={() => setAdding(false)}
        title={copy.createTitle}
        description={copy.dialogDescription}
        className="max-w-2xl"
      >
        <DecisionForm companyId={companyId} onDone={() => setAdding(false)} />
      </Dialog>

      <Dialog
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={copy.editTitle}
        description={copy.dialogDescription}
        className="max-w-2xl"
      >
        {editing && (
          <DecisionForm
            key={editing.id}
            companyId={companyId}
            entry={editing}
            onDone={() => setEditing(null)}
          />
        )}
      </Dialog>

      <ConfirmDialog
        open={toDelete !== null}
        onClose={() => setToDelete(null)}
        title={copy.deleteTitle}
        description={copy.deleteDescription}
        onConfirm={async () => {
          if (!toDelete) return;
          const result = await deleteDecisionEntry(toDelete.id);
          if (result.ok) {
            toast(copy.deleted);
            router.refresh();
          } else {
            toast(result.error, "error");
          }
        }}
      />
    </section>
  );
}
