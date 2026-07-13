"use client";

import * as React from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { COMPANY_STATUS_LABELS, CONVICTION_LABELS, toOptions } from "@/lib/labels";

export function CompaniesFilters({ sectors }: { sectors: string[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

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
        placeholder="Filtrer par nom, ticker…"
        className="h-9 w-full sm:w-56"
        aria-label="Filtrer les entreprises"
      />
      <Select
        className="w-auto"
        options={sectors.map((s) => ({ value: s, label: s }))}
        placeholder="Tous les secteurs"
        defaultValue={params.get("sector") ?? ""}
        onChange={(e) => update("sector", e.target.value)}
        aria-label="Secteur"
      />
      <Select
        className="w-auto"
        options={toOptions(COMPANY_STATUS_LABELS)}
        placeholder="Tous les statuts"
        defaultValue={params.get("status") ?? ""}
        onChange={(e) => update("status", e.target.value)}
        aria-label="Statut"
      />
      <Select
        className="w-auto"
        options={toOptions(CONVICTION_LABELS)}
        placeholder="Toute conviction"
        defaultValue={params.get("conviction") ?? ""}
        onChange={(e) => update("conviction", e.target.value)}
        aria-label="Conviction"
      />
      <Select
        className="w-auto"
        options={[
          { value: "updated", label: "Tri : modification" },
          { value: "name", label: "Tri : nom" },
          { value: "conviction", label: "Tri : conviction" },
        ]}
        defaultValue={params.get("sort") ?? "updated"}
        onChange={(e) => update("sort", e.target.value)}
        aria-label="Tri"
      />
    </div>
  );
}
