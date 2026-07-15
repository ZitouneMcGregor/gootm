import Link from "next/link";
import { Building2 } from "lucide-react";
import { listCompanies, getSectors, type CompanyFilters } from "@/lib/queries";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { Card } from "@/components/ui/Card";
import { CompanyStatusBadge, ConvictionBadge } from "@/components/shared/Badges";
import { CompaniesFilters } from "@/components/companies/CompaniesFilters";
import { NewCompanyButton } from "@/components/companies/NewCompanyButton";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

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
    <div className="mx-auto max-w-6xl space-y-5 p-6">
      <PageHeader
        title="Entreprises"
        subtitle="Toutes les entreprises de ta carte de recherche."
        actions={<NewCompanyButton />}
      />

      <CompaniesFilters sectors={sectors} />

      {companies.length === 0 ? (
        hasFilters ? (
          <EmptyState
            icon={Building2}
            title="Aucune entreprise ne correspond"
            description="Ajuste ou réinitialise les filtres."
          />
        ) : (
          <EmptyState
            icon={Building2}
            title="Aucune entreprise pour le moment"
            description="Ajoute ta première entreprise pour commencer à construire ta carte de recherche."
            action={<NewCompanyButton />}
          />
        )
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-text-faint">
                  <th className="px-4 py-2.5 font-medium">Nom</th>
                  <th className="px-4 py-2.5 font-medium">Ticker</th>
                  <th className="px-4 py-2.5 font-medium">Secteur</th>
                  <th className="px-4 py-2.5 font-medium">Statut</th>
                  <th className="px-4 py-2.5 font-medium">Conviction</th>
                  <th className="px-4 py-2.5 font-medium">Modifié</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {companies.map((c) => (
                  <tr key={c.id} className="group transition-colors hover:bg-surface-2">
                    <td className="px-4 py-2.5">
                      <Link href={`/companies/${c.id}`} className="font-medium text-text hover:text-accent">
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
                    <td className="px-4 py-2.5 text-text-faint">{formatDate(c.updatedAt)}</td>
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
