"use client";

import * as React from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Select } from "@/components/ui/Select";
import { SearchInput } from "@/components/shared/SearchInput";
import { NOTE_TYPE_LABELS, toOptions } from "@/lib/labels";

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

  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    router.replace(`${pathname}?${next.toString()}`);
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <SearchInput placeholder="Rechercher dans les notes…" />
      <Select
        className="w-auto"
        options={toOptions(NOTE_TYPE_LABELS)}
        placeholder="Tous les types"
        defaultValue={params.get("type") ?? ""}
        onChange={(e) => update("type", e.target.value)}
        aria-label="Type de note"
      />
      <Select
        className="w-auto"
        options={companies}
        placeholder="Toute entreprise"
        defaultValue={params.get("companyId") ?? ""}
        onChange={(e) => update("companyId", e.target.value)}
        aria-label="Entreprise"
      />
      <Select
        className="w-auto"
        options={themes}
        placeholder="Tout thème"
        defaultValue={params.get("themeId") ?? ""}
        onChange={(e) => update("themeId", e.target.value)}
        aria-label="Thème"
      />
      {tags.length > 0 && (
        <Select
          className="w-auto"
          options={tags.map((t) => ({ value: t, label: `#${t}` }))}
          placeholder="Tout tag"
          defaultValue={params.get("tag") ?? ""}
          onChange={(e) => update("tag", e.target.value)}
          aria-label="Tag"
        />
      )}
    </div>
  );
}
