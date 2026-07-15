"use client";

import { useLanguage } from "./LanguageProvider";
import { labelFor, noteTypeLabels } from "./domainLabels";

export function LocalizedNoteType({ value }: { value: string }) {
  const { locale } = useLanguage();
  return <>{labelFor(noteTypeLabels, locale, value)}</>;
}
