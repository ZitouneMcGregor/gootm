"use client";

import { ArrowRight, Search, Sparkles } from "lucide-react";
import { NewCompanyButton } from "@/components/companies/NewCompanyButton";
import { NewNoteButton } from "@/components/notes/NewNoteButton";
import { useLanguage } from "@/components/i18n/LanguageProvider";

export function ResearchLauncher() {
  const { locale } = useLanguage();
  const copy = {
    fr: {
      eyebrow: "Gootm Research",
      title: "Relie les faits. Comprends l'écosystème. Décide avec conviction.",
      subtitle:
        "Entreprises, fournisseurs, concurrents, notes, publications et risques — un seul espace pour faire émerger ce que le marché ne voit pas encore.",
      search: "Chercher dans toute ta recherche…",
      hint: "Entreprises, thèses, fournisseurs, sources, risques",
    },
    en: {
      eyebrow: "Gootm Research",
      title: "Connect the facts. Understand the ecosystem. Decide with conviction.",
      subtitle:
        "Companies, suppliers, competitors, notes, publications, and risks — one workspace for finding what the market may still be missing.",
      search: "Search all your research…",
      hint: "Companies, theses, suppliers, sources, risks",
    },
    de: {
      eyebrow: "Gootm Research",
      title: "Verbinde Fakten. Verstehe das Ökosystem. Entscheide mit Überzeugung.",
      subtitle:
        "Unternehmen, Lieferanten, Wettbewerber, Notizen, Publikationen und Risiken — ein Ort für Erkenntnisse, die der Markt noch übersieht.",
      search: "Die gesamte Recherche durchsuchen…",
      hint: "Unternehmen, Thesen, Lieferanten, Quellen, Risiken",
    },
  }[locale];

  return (
    <section className="relative overflow-hidden rounded-2xl border border-border-strong bg-surface px-5 py-6 sm:px-7 sm:py-8">
      <div
        className="pointer-events-none absolute inset-0 opacity-70"
        style={{
          background:
            "radial-gradient(circle at 85% 15%, color-mix(in srgb, var(--color-accent) 18%, transparent), transparent 34%), radial-gradient(circle at 5% 100%, color-mix(in srgb, var(--color-positive) 10%, transparent), transparent 35%)",
        }}
        aria-hidden="true"
      />
      <div className="relative max-w-4xl">
        <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-accent">
          <Sparkles size={13} aria-hidden="true" /> {copy.eyebrow}
        </p>
        <h1 className="mt-3 max-w-3xl text-2xl font-semibold leading-tight tracking-tight text-text sm:text-3xl lg:text-[2.35rem]">
          {copy.title}
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-text-muted sm:text-[15px]">
          {copy.subtitle}
        </p>

        <button
          type="button"
          onClick={() => window.dispatchEvent(new Event("gootm:open-search"))}
          className="group mt-6 flex min-h-12 w-full max-w-2xl items-center gap-3 rounded-xl border border-border-strong bg-bg/85 px-4 text-left shadow-xl shadow-black/5 transition-all hover:border-accent/60 hover:bg-bg"
          aria-label={copy.search}
        >
          <Search size={18} className="flex-shrink-0 text-text-faint" aria-hidden="true" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium text-text">{copy.search}</span>
            <span className="hidden truncate text-[11px] text-text-faint sm:block">
              {copy.hint}
            </span>
          </span>
          <kbd className="hidden rounded-md border border-border bg-surface px-2 py-1 text-[10px] text-text-faint sm:block">
            ⌘K
          </kbd>
          <ArrowRight
            size={16}
            className="text-text-faint transition-transform group-hover:translate-x-0.5 group-hover:text-accent"
            aria-hidden="true"
          />
        </button>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <NewNoteButton />
          <NewCompanyButton />
        </div>
      </div>
    </section>
  );
}
