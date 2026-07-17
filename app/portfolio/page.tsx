import { getPortfolio, getCompanyOptionsWithTicker } from "@/lib/queries";
import { PageHeader } from "@/components/shared/PageHeader";
import { PortfolioView } from "@/components/portfolio/PortfolioView";
import { LocalizedText } from "@/components/i18n/LocalizedText";

export const dynamic = "force-dynamic";

export default async function PortfolioPage() {
  const [positions, companies] = await Promise.all([getPortfolio(), getCompanyOptionsWithTicker()]);

  return (
    <div className="mx-auto w-full max-w-[1500px] space-y-5 px-4 py-5 sm:px-6 sm:py-6">
      <PageHeader
        title={<LocalizedText copy={{ fr: "Portefeuille", en: "Portfolio", de: "Portfolio" }} />}
        subtitle={
          <LocalizedText
            copy={{
              fr: "Tes positions, leur valeur en direct et leur performance.",
              en: "Your positions, live value, and performance.",
              de: "Deine Positionen, ihr aktueller Wert und ihre Performance.",
            }}
          />
        }
      />
      <PortfolioView positions={positions} companies={companies} />
    </div>
  );
}
