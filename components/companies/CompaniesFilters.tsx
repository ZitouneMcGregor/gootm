"use client";

import * as React from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { companyStatusLabels, convictionLabels } from "@/components/i18n/domainLabels";

export function CompaniesFilters({ sectors }: { sectors: string[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { locale } = useLanguage();
  const copy = {
    fr: {
      filter: "Filtrer par nom, ticker…",
      filterAria: "Filtrer les entreprises",
      sectors: "Tous les secteurs",
      sector: "Secteur",
      statuses: "Tous les statuts",
      status: "Statut",
      convictions: "Toute conviction",
      conviction: "Conviction",
      sort: "Tri",
      modified: "Tri : modification",
      name: "Tri : nom",
      convictionSort: "Tri : conviction",
    },
    en: {
      filter: "Filter by name or ticker…",
      filterAria: "Filter companies",
      sectors: "All sectors",
      sector: "Sector",
      statuses: "All statuses",
      status: "Status",
      convictions: "Any conviction",
      conviction: "Conviction",
      sort: "Sort",
      modified: "Sort: modified",
      name: "Sort: name",
      convictionSort: "Sort: conviction",
    },
    de: {
      filter: "Nach Name oder Ticker filtern…",
      filterAria: "Unternehmen filtern",
      sectors: "Alle Sektoren",
      sector: "Sektor",
      statuses: "Alle Status",
      status: "Status",
      convictions: "Alle Überzeugungen",
      conviction: "Überzeugung",
      sort: "Sortierung",
      modified: "Sortierung: Änderung",
      name: "Sortierung: Name",
      convictionSort: "Sortierung: Überzeugung",
    },
  }[locale];

  const [q, setQ] = React.useState(params.get("q") ?? "");

  const update = React.useCallback(
    (key: string, value: string) => {
      const next = new URLSearchParams(params.toString());
      if (value) next.set(key, value);
      else next.delete(key);
      router.replace(`${pathname}?${next.toString()}`);
    },
    [params, pathname, router]
  );

  // Débounce de la recherche texte
  React.useEffect(() => {
    const h = setTimeout(() => update("q", q), 250);
    return () => clearTimeout(h);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={copy.filter}
        className="h-9 w-full sm:w-56"
        aria-label={copy.filterAria}
      />
      <Select
        className="w-auto"
        options={sectors.map((s) => ({ value: s, label: s }))}
        placeholder={copy.sectors}
        defaultValue={params.get("sector") ?? ""}
        onChange={(e) => update("sector", e.target.value)}
        aria-label={copy.sector}
      />
      <Select
        className="w-auto"
        options={Object.entries(companyStatusLabels[locale]).map(([value, label]) => ({
          value,
          label,
        }))}
        placeholder={copy.statuses}
        defaultValue={params.get("status") ?? ""}
        onChange={(e) => update("status", e.target.value)}
        aria-label={copy.status}
      />
      <Select
        className="w-auto"
        options={Object.entries(convictionLabels[locale]).map(([value, label]) => ({
          value,
          label,
        }))}
        placeholder={copy.convictions}
        defaultValue={params.get("conviction") ?? ""}
        onChange={(e) => update("conviction", e.target.value)}
        aria-label={copy.conviction}
      />
      <Select
        className="w-auto"
        options={[
          { value: "updated", label: copy.modified },
          { value: "name", label: copy.name },
          { value: "conviction", label: copy.convictionSort },
        ]}
        defaultValue={params.get("sort") ?? "updated"}
        onChange={(e) => update("sort", e.target.value)}
        aria-label={copy.sort}
      />
    </div>
  );
}
