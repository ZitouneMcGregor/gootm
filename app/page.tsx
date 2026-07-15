import Link from "next/link";
import { Building2, Layers, StickyNote, ArrowRight } from "lucide-react";
import { getOverview, getPortfolio, getWatchlist } from "@/lib/queries";
import { PageHeader } from "@/components/shared/PageHeader";
import { MarketSnapshot } from "@/components/portfolio/MarketSnapshot";
import { Card } from "@/components/ui/Card";
import { CompanyStatusBadge, ConvictionBadge, ThemeStatusBadge } from "@/components/shared/Badges";
import { NOTE_TYPE_LABELS } from "@/lib/labels";
import { formatDate, relativeDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

const kindMeta = {
  company: { icon: Building2, label: "Entreprise" },
  theme: { icon: Layers, label: "Thème" },
  note: { icon: StickyNote, label: "Note" },
};

export default async function OverviewPage() {
  const [{ recent, activeThemes, followedCompanies, recentNotes }, positions, watchlist] =
    await Promise.all([getOverview(), getPortfolio(), getWatchlist()]);

  return (
    <div className="mx-auto max-w-6xl space-y-8 p-6">
      <PageHeader
        title="Vue d'ensemble"
        subtitle="Ton espace de recherche et de réflexion sur les entreprises."
      />

      {/* Reprendre la recherche */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-text-muted">Reprendre la recherche</h2>
        {recent.length === 0 ? (
          <Card className="px-4 py-6 text-sm text-text-faint">
            Rien pour l&apos;instant. Crée une entreprise, un thème ou une note pour démarrer.
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {recent.map((item) => {
              const Meta = kindMeta[item.kind];
              const Icon = Meta.icon;
              return (
                <Link key={`${item.kind}-${item.id}`} href={item.href}>
                  <Card className="group h-full px-4 py-3 transition-colors hover:border-border-strong">
                    <div className="flex items-center gap-2 text-xs text-text-faint">
                      <Icon size={13} aria-hidden="true" />
                      {Meta.label}
                      <span className="ml-auto">{relativeDate(item.updatedAt)}</span>
                    </div>
                    <div className="mt-1.5 truncate font-medium text-text">
                      {item.name}
                    </div>
                    {item.description && (
                      <p className="mt-0.5 line-clamp-2 text-sm text-text-muted">{item.description}</p>
                    )}
                  </Card>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* Portefeuille & liste de suivi */}
      {(positions.length > 0 || watchlist.length > 0) && (
        <MarketSnapshot positions={positions} watchlist={watchlist} />
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Recherches actives */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-text-muted">Recherches actives</h2>
            <Link href="/themes" className="text-xs text-accent hover:underline">
              Tous les thèmes
            </Link>
          </div>
          <Card>
            {activeThemes.length === 0 ? (
              <div className="px-4 py-6 text-sm text-text-faint">Aucun thème actif.</div>
            ) : (
              <ul className="divide-y divide-border">
                {activeThemes.map((t) => (
                  <li key={t.id}>
                    <Link
                      href={`/themes/${t.id}`}
                      className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-surface-2"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="truncate font-medium text-text">{t.name}</span>
                          <ThemeStatusBadge status={t.status} />
                        </div>
                        {t.description && (
                          <p className="mt-0.5 truncate text-sm text-text-muted">{t.description}</p>
                        )}
                      </div>
                      <div className="flex-shrink-0 text-right text-xs text-text-faint">
                        <div>{t.companyCount} entreprise(s)</div>
                        <div>{t._count.notes} note(s)</div>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </section>

        {/* Entreprises suivies */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-text-muted">Entreprises suivies</h2>
            <Link href="/companies" className="text-xs text-accent hover:underline">
              Toutes les entreprises
            </Link>
          </div>
          <Card>
            {followedCompanies.length === 0 ? (
              <div className="px-4 py-6 text-sm text-text-faint">Aucune entreprise suivie.</div>
            ) : (
              <ul className="divide-y divide-border">
                {followedCompanies.map((c) => (
                  <li key={c.id}>
                    <Link
                      href={`/companies/${c.id}`}
                      className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-surface-2"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="truncate font-medium text-text">{c.name}</span>
                          {c.ticker && (
                            <span className="text-xs text-text-faint">{c.ticker}</span>
                          )}
                        </div>
                        <div className="mt-1 flex items-center gap-2">
                          <CompanyStatusBadge status={c.status} />
                          <ConvictionBadge conviction={c.conviction} />
                        </div>
                      </div>
                      <span className="flex-shrink-0 text-xs text-text-faint">
                        {formatDate(c.updatedAt)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </section>
      </div>

      {/* Notes récentes */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-text-muted">Notes récentes</h2>
          <Link href="/notes" className="text-xs text-accent hover:underline">
            Toutes les notes
          </Link>
        </div>
        <Card>
          {recentNotes.length === 0 ? (
            <div className="px-4 py-6 text-sm text-text-faint">Aucune note.</div>
          ) : (
            <ul className="divide-y divide-border">
              {recentNotes.map((n) => (
                <li key={n.id}>
                  <Link
                    href={`/notes/${n.id}`}
                    className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-surface-2"
                  >
                    <StickyNote size={15} className="flex-shrink-0 text-text-faint" aria-hidden="true" />
                    <div className="min-w-0 flex-1">
                      <span className="truncate font-medium text-text">{n.title}</span>
                      <div className="mt-0.5 flex items-center gap-2 text-xs text-text-faint">
                        <span>{NOTE_TYPE_LABELS[n.type] ?? n.type}</span>
                        {(n.company || n.theme) && (
                          <span>· {n.company?.name ?? n.theme?.name}</span>
                        )}
                      </div>
                    </div>
                    <span className="flex-shrink-0 text-xs text-text-faint">
                      {formatDate(n.updatedAt)}
                    </span>
                    <ArrowRight
                      size={14}
                      className="flex-shrink-0 text-text-faint opacity-0 transition-opacity group-hover:opacity-100"
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </section>
    </div>
  );
}
