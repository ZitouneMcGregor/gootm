import { getPortfolio, getCompanyOptionsWithTicker } from "@/lib/queries";
import { PageHeader } from "@/components/shared/PageHeader";
import { PortfolioView } from "@/components/portfolio/PortfolioView";

export const dynamic = "force-dynamic";

export default async function PortfolioPage() {
  const [positions, companies] = await Promise.all([
    getPortfolio(),
    getCompanyOptionsWithTicker(),
  ]);

  return (
    <div className="mx-auto max-w-6xl space-y-5 p-6">
      <PageHeader
        title="Portefeuille"
        subtitle="Tes positions, leur valeur en direct et leur performance."
      />
      <PortfolioView positions={positions} companies={companies} />
    </div>
  );
}
