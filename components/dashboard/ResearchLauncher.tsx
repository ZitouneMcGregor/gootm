"use client";

import { ArrowRight, Search } from "lucide-react";
import { NewCompanyButton } from "@/components/companies/NewCompanyButton";
import { NewNoteButton } from "@/components/notes/NewNoteButton";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Logo } from "@/components/shared/Logo";

export function ResearchLauncher() {
  const { locale } = useLanguage();
  const copy = {
    fr: {
      eyebrow: "Gootm Research",
      title: "L'essentiel pour décider, sans bruit.",
      subtitle:
        "Portefeuille, signaux de marché et priorités de recherche réunis dans un cockpit clair.",
      search: "Chercher dans toute ta recherche…",
      hint: "Entreprises, thèses, fournisseurs, sources, risques",
    },
    en: {
      eyebrow: "Gootm Research",
      title: "What matters to decide, without the noise.",
      subtitle:
        "Portfolio, market signals, and research priorities brought together in one clear cockpit.",
      search: "Search all your research…",
      hint: "Companies, theses, suppliers, sources, risks",
    },
    de: {
      eyebrow: "Gootm Research",
      title: "Das Wesentliche für klare Entscheidungen.",
      subtitle:
        "Portfolio, Marktsignale und Rechercheprioritäten in einem übersichtlichen Cockpit.",
      search: "Die gesamte Recherche durchsuchen…",
      hint: "Unternehmen, Thesen, Lieferanten, Quellen, Risiken",
    },
  }[locale];

  return (
    <section className="relative isolate overflow-hidden rounded-2xl border border-border-strong bg-surface px-5 py-5 shadow-2xl shadow-black/10 sm:px-7 sm:py-6">
      <Logo
        size={210}
        className="pointer-events-none absolute -right-8 -top-10 -z-10 hidden text-accent opacity-[0.08] sm:block"
      />

      <div className="relative flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
        <div className="max-w-2xl">
          <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
            <span className="h-1.5 w-1.5 rounded-full bg-accent ring-4 ring-accent/10" />
            {copy.eyebrow}
          </p>
          <h1 className="mt-2 text-2xl font-semibold leading-tight tracking-[-0.025em] text-text sm:text-[2rem]">
            {copy.title}
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-text-muted">{copy.subtitle}</p>
        </div>

        <div className="flex w-full max-w-2xl flex-col gap-2 sm:flex-row xl:max-w-xl">
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event("gootm:open-search"))}
            className="group flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-xl border border-border-strong bg-bg/75 px-3.5 text-left shadow-lg shadow-black/5 transition-all hover:border-accent/60 hover:bg-bg"
            aria-label={copy.search}
          >
            <Search size={17} className="flex-shrink-0 text-accent" aria-hidden="true" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium text-text">{copy.search}</span>
              <span className="hidden truncate text-xs text-text-faint md:block">{copy.hint}</span>
            </span>
            <kbd className="hidden rounded-md border border-border bg-surface px-2 py-1 text-[10px] text-text-faint sm:block">
              ⌘K
            </kbd>
            <ArrowRight
              size={15}
              className="text-text-faint transition-transform group-hover:translate-x-0.5 group-hover:text-accent"
              aria-hidden="true"
            />
          </button>
          <div className="flex flex-shrink-0 items-center gap-2">
            <NewNoteButton />
            <NewCompanyButton variant="secondary" />
          </div>
        </div>
      </div>
    </section>
  );
}
