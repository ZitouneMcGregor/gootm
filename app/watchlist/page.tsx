import { getWatchlist, getCompanyOptionsWithTicker } from "@/lib/queries";
import { PageHeader } from "@/components/shared/PageHeader";
import { WatchlistView } from "@/components/watchlist/WatchlistView";
import { LocalizedText } from "@/components/i18n/LocalizedText";

export const dynamic = "force-dynamic";

export default async function WatchlistPage() {
  const [items, companies] = await Promise.all([getWatchlist(), getCompanyOptionsWithTicker()]);

  return (
    <div className="mx-auto w-full max-w-[1500px] space-y-5 px-4 py-5 sm:px-6 sm:py-6">
      <PageHeader
        title={
          <LocalizedText
            copy={{ fr: "Liste de suivi", en: "Watchlist", de: "Beobachtungsliste" }}
          />
        }
        subtitle={
          <LocalizedText
            copy={{
              fr: "Les valeurs que tu gardes à l'œil, avec leurs cours en direct.",
              en: "Securities you are watching, with live prices.",
              de: "Werte, die du mit aktuellen Kursen beobachtest.",
            }}
          />
        }
      />
      <WatchlistView items={items} companies={companies} />
    </div>
  );
}
