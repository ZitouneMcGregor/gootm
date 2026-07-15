import Link from "next/link";
import { Building2 } from "lucide-react";
import { listCompanies, getSectors, type CompanyFilters } from "@/lib/queries";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { Card } from "@/components/ui/Card";
import { CompanyStatusBadge, ConvictionBadge } from "@/components/shared/Badges";
import { CompaniesFilters } from "@/components/companies/CompaniesFilters";
import { NewCompanyButton } from "@/components/companies/NewCompanyButton";
import { LocalizedDate, LocalizedText, type LocalizedCopy } from "@/components/i18n/LocalizedText";

export const dynamic = "force-dynamic";

const copy = {
  title: { fr: "Entreprises", en: "Companies", de: "Unternehmen" },
  subtitle: {
    fr: "Toutes les entreprises de ta carte de recherche.",
    en: "All companies in your research map.",
    de: "Alle Unternehmen in deiner Recherchekarte.",
  },
  noMatch: {
    fr: "Aucune entreprise ne correspond",
    en: "No companies match",
    de: "Keine passenden Unternehmen",
  },
  adjustFilters: {
    fr: "Ajuste ou réinitialise les filtres.",
    en: "Adjust or reset the filters.",
    de: "Passe die Filter an oder setze sie zurück.",
  },
  noneYet: {
    fr: "Aucune entreprise pour le moment",
    en: "No companies yet",
    de: "Noch keine Unternehmen",
  },
  addFirst: {
    fr: "Ajoute ta première entreprise pour commencer à construire ta carte de recherche.",
    en: "Add your first company to start building your research map.",
    de: "Füge dein erstes Unternehmen hinzu, um deine Recherchekarte aufzubauen.",
  },
  name: { fr: "Nom", en: "Name", de: "Name" },
  ticker: { fr: "Ticker", en: "Ticker", de: "Ticker" },
  sector: { fr: "Secteur", en: "Sector", de: "Sektor" },
  status: { fr: "Statut", en: "Status", de: "Status" },
  conviction: { fr: "Conviction", en: "Conviction", de: "Überzeugung" },
  modified: { fr: "Modifié", en: "Modified", de: "Geändert" },
} satisfies Record<string, LocalizedCopy>;

function T({ id }: { id: keyof typeof copy }) {
  return <LocalizedText copy={copy[id]} />;
}

export default async function CompaniesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const filters: CompanyFilters = {
    q: sp.q,
    sector: sp.sector,
    status: sp.status,
    conviction: sp.conviction,
    sort: (sp.sort as CompanyFilters["sort"]) ?? "updated",
  };
  const [companies, sectors] = await Promise.all([listCompanies(filters), getSectors()]);
  const hasFilters = !!(sp.q || sp.sector || sp.status || sp.conviction);

  return (
    <div className="mx-auto w-full max-w-[1920px] space-y-5 p-6">
      <PageHeader
        title={<T id="title" />}
        subtitle={<T id="subtitle" />}
        actions={<NewCompanyButton />}
      />

      <CompaniesFilters sectors={sectors} />

      {companies.length === 0 ? (
        hasFilters ? (
          <EmptyState
            icon={Building2}
            title={<T id="noMatch" />}
            description={<T id="adjustFilters" />}
          />
        ) : (
          <EmptyState
            icon={Building2}
            title={<T id="noneYet" />}
            description={<T id="addFirst" />}
            action={<NewCompanyButton />}
          />
        )
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-text-faint">
                  <th className="px-4 py-2.5 font-medium">
                    <T id="name" />
                  </th>
                  <th className="px-4 py-2.5 font-medium">
                    <T id="ticker" />
                  </th>
                  <th className="px-4 py-2.5 font-medium">
                    <T id="sector" />
                  </th>
                  <th className="px-4 py-2.5 font-medium">
                    <T id="status" />
                  </th>
                  <th className="px-4 py-2.5 font-medium">
                    <T id="conviction" />
                  </th>
                  <th className="px-4 py-2.5 font-medium">
                    <T id="modified" />
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {companies.map((c) => (
                  <tr key={c.id} className="group transition-colors hover:bg-surface-2">
                    <td className="px-4 py-2.5">
                      <Link
                        href={`/companies/${c.id}`}
                        className="font-medium text-text hover:text-accent"
                      >
                        {c.name}
                      </Link>
                    </td>
                    <td className="px-4 py-2.5 text-text-muted">{c.ticker ?? "—"}</td>
                    <td className="px-4 py-2.5 text-text-muted">{c.sector ?? "—"}</td>
                    <td className="px-4 py-2.5">
                      <CompanyStatusBadge status={c.status} />
                    </td>
                    <td className="px-4 py-2.5">
                      <ConvictionBadge conviction={c.conviction} />
                    </td>
                    <td className="px-4 py-2.5 text-text-faint">
                      <LocalizedDate value={c.updatedAt} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
