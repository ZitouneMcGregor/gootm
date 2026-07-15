import Link from "next/link";
import { Building2, Layers, StickyNote, ArrowRight } from "lucide-react";
import { getOverview, getPortfolio, getWatchlist } from "@/lib/queries";
import { PageHeader } from "@/components/shared/PageHeader";
import { MarketSnapshot } from "@/components/portfolio/MarketSnapshot";
import { Card } from "@/components/ui/Card";
import { CompanyStatusBadge, ConvictionBadge, ThemeStatusBadge } from "@/components/shared/Badges";
import { LocalizedNoteType } from "@/components/i18n/DomainLabel";
import {
  LocalizedDate,
  LocalizedRelativeDate,
  LocalizedText,
  type LocalizedCopy,
} from "@/components/i18n/LocalizedText";

export const dynamic = "force-dynamic";

const copy = {
  overviewTitle: { fr: "Vue d'ensemble", en: "Overview", de: "Übersicht" },
  overviewSubtitle: {
    fr: "Ton espace de recherche et de réflexion sur les entreprises.",
    en: "Your workspace for company research and analysis.",
    de: "Dein Arbeitsbereich für Unternehmensrecherche und -analyse.",
  },
  resumeResearch: {
    fr: "Reprendre la recherche",
    en: "Resume research",
    de: "Recherche fortsetzen",
  },
  nothingYet: {
    fr: "Rien pour l'instant. Crée une entreprise, un thème ou une note pour démarrer.",
    en: "Nothing here yet. Create a company, theme, or note to get started.",
    de: "Noch nichts vorhanden. Erstelle ein Unternehmen, Thema oder eine Notiz, um zu beginnen.",
  },
  activeResearch: { fr: "Recherches actives", en: "Active research", de: "Aktive Recherchen" },
  allThemes: { fr: "Tous les thèmes", en: "All themes", de: "Alle Themen" },
  noActiveTheme: { fr: "Aucun thème actif.", en: "No active themes.", de: "Keine aktiven Themen." },
  followedCompanies: {
    fr: "Entreprises suivies",
    en: "Followed companies",
    de: "Beobachtete Unternehmen",
  },
  allCompanies: { fr: "Toutes les entreprises", en: "All companies", de: "Alle Unternehmen" },
  noFollowedCompany: {
    fr: "Aucune entreprise suivie.",
    en: "No followed companies.",
    de: "Keine beobachteten Unternehmen.",
  },
  recentNotes: { fr: "Notes récentes", en: "Recent notes", de: "Neueste Notizen" },
  allNotes: { fr: "Toutes les notes", en: "All notes", de: "Alle Notizen" },
  noNote: { fr: "Aucune note.", en: "No notes.", de: "Keine Notizen." },
} satisfies Record<string, LocalizedCopy>;

function T({ id, values }: { id: keyof typeof copy; values?: Record<string, React.ReactNode> }) {
  return <LocalizedText copy={copy[id]} values={values} />;
}

function CountLabel({ count, kind }: { count: number; kind: "company" | "note" }) {
  const labels =
    kind === "company"
      ? {
          fr: count === 1 ? "entreprise" : "entreprises",
          en: count === 1 ? "company" : "companies",
          de: "Unternehmen",
        }
      : {
          fr: count === 1 ? "note" : "notes",
          en: count === 1 ? "note" : "notes",
          de: count === 1 ? "Notiz" : "Notizen",
        };
  return (
    <>
      {count} <LocalizedText copy={labels} />
    </>
  );
}

const kindMeta = {
  company: { icon: Building2, label: { fr: "Entreprise", en: "Company", de: "Unternehmen" } },
  theme: { icon: Layers, label: { fr: "Thème", en: "Theme", de: "Thema" } },
  note: { icon: StickyNote, label: { fr: "Note", en: "Note", de: "Notiz" } },
};

export default async function OverviewPage() {
  const [{ recent, activeThemes, followedCompanies, recentNotes }, positions, watchlist] =
    await Promise.all([getOverview(), getPortfolio(), getWatchlist()]);

  return (
    <div className="mx-auto w-full max-w-[1920px] space-y-8 p-6">
      <PageHeader title={<T id="overviewTitle" />} subtitle={<T id="overviewSubtitle" />} />

      {/* Reprendre la recherche */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-text-muted">
          <T id="resumeResearch" />
        </h2>
        {recent.length === 0 ? (
          <Card className="px-4 py-6 text-sm text-text-faint">
            <T id="nothingYet" />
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
                      <LocalizedText copy={Meta.label} />
                      <span className="ml-auto">
                        <LocalizedRelativeDate value={item.updatedAt} />
                      </span>
                    </div>
                    <div className="mt-1.5 truncate font-medium text-text">{item.name}</div>
                    {item.description && (
                      <p className="mt-0.5 line-clamp-2 text-sm text-text-muted">
                        {item.description}
                      </p>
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
            <h2 className="text-sm font-semibold text-text-muted">
              <T id="activeResearch" />
            </h2>
            <Link href="/themes" className="text-xs text-accent hover:underline">
              <T id="allThemes" />
            </Link>
          </div>
          <Card>
            {activeThemes.length === 0 ? (
              <div className="px-4 py-6 text-sm text-text-faint">
                <T id="noActiveTheme" />
              </div>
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
                        <div>
                          <CountLabel count={t.companyCount} kind="company" />
                        </div>
                        <div>
                          <CountLabel count={t._count.notes} kind="note" />
                        </div>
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
            <h2 className="text-sm font-semibold text-text-muted">
              <T id="followedCompanies" />
            </h2>
            <Link href="/companies" className="text-xs text-accent hover:underline">
              <T id="allCompanies" />
            </Link>
          </div>
          <Card>
            {followedCompanies.length === 0 ? (
              <div className="px-4 py-6 text-sm text-text-faint">
                <T id="noFollowedCompany" />
              </div>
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
                          {c.ticker && <span className="text-xs text-text-faint">{c.ticker}</span>}
                        </div>
                        <div className="mt-1 flex items-center gap-2">
                          <CompanyStatusBadge status={c.status} />
                          <ConvictionBadge conviction={c.conviction} />
                        </div>
                      </div>
                      <span className="flex-shrink-0 text-xs text-text-faint">
                        <LocalizedDate value={c.updatedAt} />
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
          <h2 className="text-sm font-semibold text-text-muted">
            <T id="recentNotes" />
          </h2>
          <Link href="/notes" className="text-xs text-accent hover:underline">
            <T id="allNotes" />
          </Link>
        </div>
        <Card>
          {recentNotes.length === 0 ? (
            <div className="px-4 py-6 text-sm text-text-faint">
              <T id="noNote" />
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {recentNotes.map((n) => (
                <li key={n.id}>
                  <Link
                    href={`/notes/${n.id}`}
                    className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-surface-2"
                  >
                    <StickyNote
                      size={15}
                      className="flex-shrink-0 text-text-faint"
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <span className="truncate font-medium text-text">{n.title}</span>
                      <div className="mt-0.5 flex items-center gap-2 text-xs text-text-faint">
                        <span>
                          <LocalizedNoteType value={n.type} />
                        </span>
                        {(n.company || n.theme) && (
                          <span>· {n.company?.name ?? n.theme?.name}</span>
                        )}
                      </div>
                    </div>
                    <span className="flex-shrink-0 text-xs text-text-faint">
                      <LocalizedDate value={n.updatedAt} />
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
