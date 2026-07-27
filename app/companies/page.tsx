import Link from "next/link";
import { Building2 } from "lucide-react";
import { listCompanies, getSectors, type CompanyFilters } from "@/lib/queries";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { NetworkMark } from "@/components/shared/NetworkMark";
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
    <div className="mx-auto w-full max-w-[1500px] space-y-5 px-4 py-5 sm:px-6 sm:py-6">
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
        <>
          <div className="grid grid-cols-1 gap-3 md:hidden">
            {companies.map((c) => (
              <Link key={c.id} href={`/companies/${c.id}`} className="group">
                <Card className="p-4 transition-colors group-hover:border-border-strong group-hover:bg-surface-2/35">
                  <div className="flex items-start gap-3">
                    <NetworkMark name={c.name} ticker={c.ticker} url={c.website} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h2 className="truncate font-semibold text-text group-hover:text-accent">
                            {c.name}
                          </h2>
                          <p className="mt-0.5 text-xs font-medium uppercase tracking-wide text-text-faint">
                            {c.ticker ?? "—"}
                          </p>
                        </div>
                        <CompanyStatusBadge status={c.status} />
                      </div>
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <ConvictionBadge conviction={c.conviction} />
                        {c.sector && (
                          <span className="truncate text-sm text-text-muted">{c.sector}</span>
                        )}
                      </div>
                      <p className="mt-3 text-xs text-text-faint">
                        <T id="modified" /> · <LocalizedDate value={c.updatedAt} />
                      </p>
                    </div>
                  </div>
                </Card>
              </Link>
            ))}
          </div>

          <Card className="hidden md:block">
            <table className="w-full table-fixed text-sm">
              <thead className="sticky top-0 z-10 bg-surface">
                <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-text-faint">
                  <th className="w-[34%] px-5 py-3 font-medium">
                    <T id="name" />
                  </th>
                  <th className="w-[22%] px-4 py-3 font-medium">
                    <T id="sector" />
                  </th>
                  <th className="w-[17%] px-4 py-3 font-medium">
                    <T id="status" />
                  </th>
                  <th className="w-[15%] px-4 py-3 font-medium">
                    <T id="conviction" />
                  </th>
                  <th className="w-[12%] px-4 py-3 text-right font-medium">
                    <T id="modified" />
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {companies.map((c) => (
                  <tr key={c.id} className="group transition-colors hover:bg-surface-2/70">
                    <td className="px-5 py-3.5">
                      <div className="flex min-w-0 items-center gap-3">
                        <NetworkMark name={c.name} ticker={c.ticker} url={c.website} size="sm" />
                        <div className="min-w-0">
                          <Link
                            href={`/companies/${c.id}`}
                            className="block truncate font-semibold text-text hover:text-accent"
                          >
                            {c.name}
                          </Link>
                          <span className="mt-0.5 block text-xs font-medium uppercase tracking-wide text-text-faint">
                            {c.ticker ?? "—"}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="truncate px-4 py-3.5 text-text-muted">{c.sector ?? "—"}</td>
                    <td className="px-4 py-3.5">
                      <CompanyStatusBadge status={c.status} />
                    </td>
                    <td className="px-4 py-3.5">
                      <ConvictionBadge conviction={c.conviction} />
                    </td>
                    <td className="px-4 py-3.5 text-right text-text-faint">
                      <LocalizedDate value={c.updatedAt} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </>
      )}
    </div>
  );
}
