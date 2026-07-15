"use client";

import * as React from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Select } from "@/components/ui/Select";
import { SearchInput } from "@/components/shared/SearchInput";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { noteTypeLabels } from "@/components/i18n/domainLabels";

interface Option {
  value: string;
  label: string;
}

export function NotesFilters({
  companies,
  themes,
  tags,
}: {
  companies: Option[];
  themes: Option[];
  tags: string[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { locale } = useLanguage();
  const copy = {
    fr: {
      search: "Rechercher dans les notes…",
      allTypes: "Tous les types",
      noteType: "Type de note",
      allCompanies: "Toute entreprise",
      company: "Entreprise",
      allThemes: "Tout thème",
      theme: "Thème",
      allTags: "Tout tag",
      tag: "Tag",
    },
    en: {
      search: "Search notes…",
      allTypes: "All types",
      noteType: "Note type",
      allCompanies: "Any company",
      company: "Company",
      allThemes: "Any theme",
      theme: "Theme",
      allTags: "Any tag",
      tag: "Tag",
    },
    de: {
      search: "Notizen durchsuchen…",
      allTypes: "Alle Typen",
      noteType: "Notiztyp",
      allCompanies: "Alle Unternehmen",
      company: "Unternehmen",
      allThemes: "Alle Themen",
      theme: "Thema",
      allTags: "Alle Tags",
      tag: "Tag",
    },
  }[locale];

  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    router.replace(`${pathname}?${next.toString()}`);
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <SearchInput placeholder={copy.search} />
      <Select
        className="w-auto"
        options={Object.entries(noteTypeLabels[locale]).map(([value, label]) => ({ value, label }))}
        placeholder={copy.allTypes}
        defaultValue={params.get("type") ?? ""}
        onChange={(e) => update("type", e.target.value)}
        aria-label={copy.noteType}
      />
      <Select
        className="w-auto"
        options={companies}
        placeholder={copy.allCompanies}
        defaultValue={params.get("companyId") ?? ""}
        onChange={(e) => update("companyId", e.target.value)}
        aria-label={copy.company}
      />
      <Select
        className="w-auto"
        options={themes}
        placeholder={copy.allThemes}
        defaultValue={params.get("themeId") ?? ""}
        onChange={(e) => update("themeId", e.target.value)}
        aria-label={copy.theme}
      />
      {tags.length > 0 && (
        <Select
          className="w-auto"
          options={tags.map((t) => ({ value: t, label: `#${t}` }))}
          placeholder={copy.allTags}
          defaultValue={params.get("tag") ?? ""}
          onChange={(e) => update("tag", e.target.value)}
          aria-label={copy.tag}
        />
      )}
    </div>
  );
}
