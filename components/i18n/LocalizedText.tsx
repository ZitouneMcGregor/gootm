"use client";

import * as React from "react";
import { type Locale, useLanguage } from "./LanguageProvider";

export type LocalizedCopy = Record<Locale, string>;

function interpolate(text: string, values?: Record<string, React.ReactNode>) {
  if (!values) return text;
  return text.replace(/\{(\w+)\}/g, (match, key) => String(values[key] ?? match));
}

export function useLocalizedText(copy: LocalizedCopy) {
  const { locale } = useLanguage();
  return copy[locale];
}

export function LocalizedText({
  copy,
  values,
}: {
  copy: LocalizedCopy;
  values?: Record<string, React.ReactNode>;
}) {
  return <>{interpolate(useLocalizedText(copy), values)}</>;
}

const localeTags: Record<Locale, string> = {
  fr: "fr-FR",
  en: "en-GB",
  de: "de-DE",
};

export function LocalizedDate({ value }: { value: Date | string | null | undefined }) {
  const { locale } = useLanguage();
  if (!value) return <>—</>;
  return (
    <>
      {new Intl.DateTimeFormat(localeTags[locale], {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }).format(new Date(value))}
    </>
  );
}

export function formatRelativeDate(value: Date | string | null | undefined, locale: Locale) {
  if (!value) return "—";
  const diff = Math.round((new Date(value).getTime() - Date.now()) / 1000);
  const abs = Math.abs(diff);
  const formatter = new Intl.RelativeTimeFormat(localeTags[locale], { numeric: "auto" });
  if (abs < 60) return formatter.format(diff, "second");
  if (abs < 3600) return formatter.format(Math.round(diff / 60), "minute");
  if (abs < 86400) return formatter.format(Math.round(diff / 3600), "hour");
  if (abs < 2592000) return formatter.format(Math.round(diff / 86400), "day");
  if (abs < 31536000) return formatter.format(Math.round(diff / 2592000), "month");
  return formatter.format(Math.round(diff / 31536000), "year");
}

export function LocalizedRelativeDate({ value }: { value: Date | string | null | undefined }) {
  const { locale } = useLanguage();
  return <>{formatRelativeDate(value, locale)}</>;
}
