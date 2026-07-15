import { getWatchlist, getCompanyOptionsWithTicker } from "@/lib/queries";
import { PageHeader } from "@/components/shared/PageHeader";
import { WatchlistView } from "@/components/watchlist/WatchlistView";

export const dynamic = "force-dynamic";

export default async function WatchlistPage() {
  const [items, companies] = await Promise.all([getWatchlist(), getCompanyOptionsWithTicker()]);

  return (
    <div className="mx-auto max-w-6xl space-y-5 p-6">
      <PageHeader
        title="Liste de suivi"
        subtitle="Les valeurs que tu gardes à l'œil, avec leurs cours en direct."
      />
      <WatchlistView items={items} companies={companies} />
    </div>
  );
}
