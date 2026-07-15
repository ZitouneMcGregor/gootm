"use client";

import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { COMPANY_STATUS_TONE, THEME_STATUS_TONE } from "@/lib/labels";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import {
  companyStatusLabels,
  convictionLabels,
  labelFor,
  noteTypeLabels,
  themeStatusLabels,
} from "@/components/i18n/domainLabels";

export function CompanyStatusBadge({ status }: { status: string }) {
  const { locale } = useLanguage();
  return (
    <Badge tone={(COMPANY_STATUS_TONE[status] ?? "neutral") as BadgeTone}>
      {labelFor(companyStatusLabels, locale, status)}
    </Badge>
  );
}

export function ThemeStatusBadge({ status }: { status: string }) {
  const { locale } = useLanguage();
  return (
    <Badge tone={(THEME_STATUS_TONE[status] ?? "neutral") as BadgeTone}>
      {labelFor(themeStatusLabels, locale, status)}
    </Badge>
  );
}

const CONVICTION_TONE: Record<string, BadgeTone> = {
  NON_DEFINIE: "neutral",
  FAIBLE: "neutral",
  MOYENNE: "accent",
  FORTE: "positive",
};

export function ConvictionBadge({ conviction }: { conviction: string }) {
  const { locale } = useLanguage();
  if (conviction === "NON_DEFINIE") {
    return <span className="text-xs text-text-faint">—</span>;
  }
  return (
    <Badge tone={CONVICTION_TONE[conviction] ?? "neutral"}>
      {labelFor(convictionLabels, locale, conviction)}
    </Badge>
  );
}

export function NoteTypeBadge({ type }: { type: string }) {
  const { locale } = useLanguage();
  return <Badge tone="neutral">{labelFor(noteTypeLabels, locale, type)}</Badge>;
}

export function RiskStatusBadge({ status }: { status: string }) {
  const { locale } = useLanguage();
  const labels = {
    fr: { ACTIF: "Actif", RESOLU: "Résolu" },
    en: { ACTIF: "Active", RESOLU: "Resolved" },
    de: { ACTIF: "Aktiv", RESOLU: "Gelöst" },
  } as const;
  return (
    <Badge tone={status === "RESOLU" ? "positive" : "accent"}>
      {labels[locale][status as keyof (typeof labels)[typeof locale]] ?? status}
    </Badge>
  );
}
