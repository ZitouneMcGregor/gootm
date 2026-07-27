"use client";

import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Logo } from "@/components/shared/Logo";

export function ResearchLauncher() {
  const { locale } = useLanguage();
  const copy = {
    fr: {
      eyebrow: "Vue d'ensemble",
      title: "À traiter maintenant",
      subtitle:
        "Priorités de recherche, inconnues et risques qui peuvent encore faire bouger la décision.",
    },
    en: {
      eyebrow: "Overview",
      title: "What needs attention now",
      subtitle: "Research priorities, unknowns, and risks that may still change the decision.",
    },
    de: {
      eyebrow: "Übersicht",
      title: "Was jetzt Aufmerksamkeit braucht",
      subtitle:
        "Rechercheprioritäten, offene Fragen und Risiken, die die Entscheidung noch verändern können.",
    },
  }[locale];

  return (
    <header className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 gap-y-1 border-b border-border/80 pb-4 md:grid-cols-[auto_minmax(0,1fr)_minmax(260px,0.7fr)] md:items-center">
      <span className="row-span-2 grid h-10 w-10 flex-shrink-0 place-items-center rounded-xl border border-accent/25 bg-accent-soft/55 text-accent md:row-span-1">
        <Logo size={23} />
      </span>
      <div className="min-w-0">
        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">
          {copy.eyebrow}
        </p>
        <h1 className="mt-0.5 text-xl font-semibold leading-tight tracking-[-0.02em] text-text sm:text-2xl">
          {copy.title}
        </h1>
      </div>
      <p className="col-start-2 text-sm leading-relaxed text-text-muted md:col-start-3 md:text-right">
        {copy.subtitle}
      </p>
    </header>
  );
}
