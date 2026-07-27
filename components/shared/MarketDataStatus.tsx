"use client";

import { AlertTriangle, Clock3, Loader2 } from "lucide-react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import type { QuoteLoadError } from "@/components/shared/useQuotes";
import { cn } from "@/lib/utils";

export function MarketDataStatus({
  loading,
  error,
  updatedAt,
  className,
}: {
  loading: boolean;
  error: QuoteLoadError | null;
  updatedAt: Date | null;
  className?: string;
}) {
  const { locale } = useLanguage();
  const copy = {
    fr: {
      loading: "Actualisation des cours…",
      updated: "Cours mis à jour",
      network: "Actualisation impossible.",
      unavailable: "Cours indisponibles pour le moment.",
      partial: "Certaines données de marché sont indisponibles.",
      cached: "Les derniers cours connus restent affichés.",
      lastKnown: "Dernières données",
      missing: "Indisponible",
      fx: "change",
    },
    en: {
      loading: "Updating market prices…",
      updated: "Prices updated",
      network: "Unable to refresh prices.",
      unavailable: "Market prices are currently unavailable.",
      partial: "Some market data is unavailable.",
      cached: "The latest known prices remain displayed.",
      lastKnown: "Latest data",
      missing: "Unavailable",
      fx: "FX",
    },
    de: {
      loading: "Kurse werden aktualisiert…",
      updated: "Kurse aktualisiert",
      network: "Kurse konnten nicht aktualisiert werden.",
      unavailable: "Marktkurse sind derzeit nicht verfügbar.",
      partial: "Einige Marktdaten sind nicht verfügbar.",
      cached: "Die zuletzt bekannten Kurse bleiben sichtbar.",
      lastKnown: "Letzte Daten",
      missing: "Nicht verfügbar",
      fx: "Devisen",
    },
  }[locale];

  const localeTag = locale === "fr" ? "fr-FR" : locale === "de" ? "de-DE" : "en-GB";
  const timestamp = updatedAt
    ? new Intl.DateTimeFormat(localeTag, {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(updatedAt)
    : null;
  const missing = error
    ? [
        ...error.symbols.slice(0, 3),
        ...error.currencies.slice(0, 2).map((item) => `${copy.fx} ${item}`),
      ]
    : [];
  const moreCount = error
    ? Math.max(0, error.symbols.length + error.currencies.length - missing.length)
    : 0;
  const missingLabel = missing.length
    ? `${copy.missing} : ${missing.join(", ")}${moreCount ? ` +${moreCount}` : ""}.`
    : "";

  let message: string | null = null;
  if (error?.kind === "partial") {
    message = `${copy.partial} ${missingLabel}`;
  } else if (error?.kind === "unavailable") {
    message = `${copy.unavailable} ${missingLabel}`;
  } else if (error?.kind === "network") {
    message = copy.network;
  } else if (loading) {
    message = copy.loading;
  } else if (timestamp) {
    message = `${copy.updated} ${timestamp} · Yahoo Finance`;
  }

  if (!message) return null;

  const detail = error
    ? timestamp
      ? `${copy.cached} ${copy.lastKnown} : ${timestamp}.`
      : null
    : loading && timestamp
      ? `${copy.lastKnown} : ${timestamp}.`
      : null;
  const Icon = error ? AlertTriangle : loading ? Loader2 : Clock3;

  return (
    <div
      role={error ? "alert" : "status"}
      aria-live="polite"
      className={cn(
        "flex min-w-0 items-start gap-2 text-xs leading-relaxed",
        error
          ? "rounded-md border border-negative/25 bg-negative-soft/35 px-3 py-2 text-negative"
          : "text-text-faint",
        className
      )}
    >
      <Icon
        size={13}
        className={cn("mt-0.5 flex-shrink-0", loading && !error && "animate-spin")}
        aria-hidden="true"
      />
      <span>
        <span>{message}</span>
        {detail && <span className="ml-1 text-text-muted">{detail}</span>}
      </span>
    </div>
  );
}
