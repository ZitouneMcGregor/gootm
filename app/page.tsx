import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Building2,
  Clock3,
  FileQuestion,
  Layers,
  Network,
  ShieldAlert,
  StickyNote,
} from "lucide-react";
import { getOverview, getPortfolio, getWatchlist } from "@/lib/queries";
import { ResearchLauncher } from "@/components/dashboard/ResearchLauncher";
import { MarketSnapshot } from "@/components/portfolio/MarketSnapshot";
import { Card } from "@/components/ui/Card";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { CompanyStatusBadge, ConvictionBadge, ThemeStatusBadge } from "@/components/shared/Badges";
import {
  LocalizedRelativeDate,
  LocalizedText,
  type LocalizedCopy,
} from "@/components/i18n/LocalizedText";

export const dynamic = "force-dynamic";

const copy = {
  priorities: {
    fr: "Priorités de recherche",
    en: "Research priorities",
    de: "Rechercheprioritäten",
  },
  prioritiesHelp: {
    fr: "Les fiches qui ont le plus besoin d'une prochaine action concrète.",
    en: "The records that most need a concrete next action.",
    de: "Die Einträge, die am dringendsten einen konkreten nächsten Schritt brauchen.",
  },
  allCompanies: { fr: "Toutes les entreprises", en: "All companies", de: "Alle Unternehmen" },
  noPriority: {
    fr: "Toutes les recherches sont structurées. Beau travail.",
    en: "Every research record is structured. Nice work.",
    de: "Alle Recherchen sind strukturiert. Gute Arbeit.",
  },
  coverage: { fr: "couverture", en: "coverage", de: "Abdeckung" },
  sourcesShort: { fr: "sources", en: "sources", de: "Quellen" },
  relationsShort: { fr: "relations", en: "relations", de: "Beziehungen" },
  questions: { fr: "Questions à résoudre", en: "Questions to resolve", de: "Offene Fragen" },
  questionsHelp: {
    fr: "Les inconnues qui peuvent encore changer la décision.",
    en: "Unknowns that may still change the decision.",
    de: "Unbekannte, die die Entscheidung noch verändern können.",
  },
  noQuestions: {
    fr: "Aucune question ouverte structurée.",
    en: "No structured open questions.",
    de: "Keine strukturierten offenen Fragen.",
  },
  signals: { fr: "Signaux de risque", en: "Risk signals", de: "Risikosignale" },
  signalsHelp: {
    fr: "Les risques actifs à garder dans le champ de vision.",
    en: "Active risks worth keeping in view.",
    de: "Aktive Risiken, die im Blick bleiben sollten.",
  },
  allRisks: { fr: "Voir les entreprises", en: "View companies", de: "Unternehmen anzeigen" },
  sourceInbox: {
    fr: "Sources à consolider",
    en: "Sources to consolidate",
    de: "Zu konsolidierende Quellen",
  },
  sourceInboxHelp: {
    fr: "Publications auxquelles il manque du contexte, une date ou un niveau de confiance fort.",
    en: "Publications missing context, a date, or a strong confidence level.",
    de: "Publikationen ohne Kontext, Datum oder hohes Vertrauensniveau.",
  },
  allSources: { fr: "Bibliothèque", en: "Library", de: "Bibliothek" },
  noSources: {
    fr: "Aucune source à consolider.",
    en: "No sources need consolidation.",
    de: "Keine Quelle muss konsolidiert werden.",
  },
  activeThemes: { fr: "Thèmes actifs", en: "Active themes", de: "Aktive Themen" },
  recent: { fr: "Activité récente", en: "Recent activity", de: "Letzte Aktivität" },
  allThemes: { fr: "Tous les thèmes", en: "All themes", de: "Alle Themen" },
  companyUniverse: {
    fr: "Entreprises suivies",
    en: "Tracked companies",
    de: "Beobachtete Unternehmen",
  },
  activeResearch: { fr: "thèmes en recherche", en: "active themes", de: "aktive Themen" },
  knowledgeBase: { fr: "Base documentaire", en: "Knowledge base", de: "Wissensbasis" },
  notesCount: { fr: "notes reliées", en: "linked notes", de: "verknüpfte Notizen" },
  structuredNetwork: {
    fr: "Réseau structuré",
    en: "Structured network",
    de: "Strukturiertes Netzwerk",
  },
  graphConnections: {
    fr: "connexions dans le graphe",
    en: "graph connections",
    de: "Graphverbindungen",
  },
  researchCoverage: {
    fr: "Couverture prioritaire",
    en: "Priority coverage",
    de: "Prioritätsabdeckung",
  },
  activeRisks: { fr: "risques actifs", en: "active risks", de: "aktive Risiken" },
  companiesCount: { fr: "entreprises", en: "companies", de: "Unternehmen" },
} satisfies Record<string, LocalizedCopy>;

const nextActionCopy = {
  activity: { fr: "Clarifier l'activité", en: "Clarify the business", de: "Geschäft klären" },
  sources: {
    fr: "Ajouter une source primaire",
    en: "Add a primary source",
    de: "Primärquelle hinzufügen",
  },
  network: {
    fr: "Cartographier la chaîne de valeur",
    en: "Map the value chain",
    de: "Wertschöpfungskette kartieren",
  },
  thesis: { fr: "Formuler la thèse", en: "Formulate the thesis", de: "These formulieren" },
  risks: { fr: "Identifier les risques", en: "Identify risks", de: "Risiken identifizieren" },
  questions: {
    fr: "Lister les questions ouvertes",
    en: "List open questions",
    de: "Offene Fragen auflisten",
  },
  status: {
    fr: "Qualifier le statut de recherche",
    en: "Set research status",
    de: "Recherchestatus festlegen",
  },
  review: {
    fr: "Relire et challenger la thèse",
    en: "Review and challenge the thesis",
    de: "These überprüfen",
  },
} satisfies Record<string, LocalizedCopy>;

const sourceReasonCopy = {
  "no-analysis": { fr: "Analyse manquante", en: "Missing analysis", de: "Analyse fehlt" },
  "no-date": { fr: "Date à vérifier", en: "Date to verify", de: "Datum prüfen" },
  confidence: {
    fr: "Confiance à renforcer",
    en: "Confidence to strengthen",
    de: "Vertrauen stärken",
  },
} satisfies Record<string, LocalizedCopy>;

function T({ id }: { id: keyof typeof copy }) {
  return <LocalizedText copy={copy[id]} />;
}

function SectionHeader({
  title,
  help,
  href,
  link,
}: {
  title: React.ReactNode;
  help?: React.ReactNode;
  href?: string;
  link?: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <h2 className="text-base font-semibold tracking-tight text-text">{title}</h2>
        {help && <p className="mt-1 max-w-2xl text-xs leading-relaxed text-text-muted">{help}</p>}
      </div>
      {href && link && (
        <Link
          href={href}
          className="group flex flex-shrink-0 items-center gap-1 text-xs font-medium text-accent hover:text-text"
        >
          {link}{" "}
          <ArrowRight
            size={12}
            aria-hidden="true"
            className="transition-transform group-hover:translate-x-0.5"
          />
        </Link>
      )}
    </div>
  );
}

function StatCard({
  icon: Icon,
  value,
  label,
  detail,
}: {
  icon: React.ElementType;
  value: React.ReactNode;
  label: React.ReactNode;
  detail: React.ReactNode;
}) {
  return (
    <div className="group relative min-w-0 overflow-hidden bg-surface px-4 py-4 sm:px-5">
      <div className="absolute inset-x-0 top-0 h-px bg-accent/35 opacity-0 transition-opacity group-hover:opacity-100" />
      <div className="flex items-start gap-3.5">
        <span className="grid h-10 w-10 flex-shrink-0 place-items-center rounded-xl border border-accent/20 bg-accent-soft/55 text-accent">
          <Icon size={17} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-2xl font-semibold leading-none tabular-nums tracking-tight text-text">
            {value}
          </p>
          <p className="mt-1.5 truncate text-xs font-semibold text-text-muted">{label}</p>
          <p className="mt-0.5 truncate text-xs text-text-faint">{detail}</p>
        </div>
      </div>
    </div>
  );
}

function actionHref(companyId: string, action: keyof typeof nextActionCopy): string {
  if (action === "sources") return `/companies/${companyId}?tab=sources`;
  if (action === "network") return `/companies/${companyId}?tab=relations`;
  if (action === "thesis") return `/companies/${companyId}?tab=these`;
  if (action === "risks") return `/companies/${companyId}?tab=risques`;
  return `/companies/${companyId}`;
}

function riskTone(level: string): BadgeTone {
  if (level === "FORT") return "negative";
  if (level === "MOYEN") return "accent";
  return "neutral";
}

const activityMeta = {
  company: { icon: Building2, label: { fr: "Entreprise", en: "Company", de: "Unternehmen" } },
  theme: { icon: Layers, label: { fr: "Thème", en: "Theme", de: "Thema" } },
  note: { icon: StickyNote, label: { fr: "Note", en: "Note", de: "Notiz" } },
};

export default async function OverviewPage() {
  const [overview, positions, watchlist] = await Promise.all([
    getOverview(),
    getPortfolio(),
    getWatchlist(),
  ]);
  const { recent, activeThemes, researchQueue, openQuestions, sourceInbox, riskSignals, stats } =
    overview;

  return (
    <div className="mx-auto w-full max-w-[1460px] space-y-6 p-4 pb-8 sm:p-6 sm:pb-10 lg:p-7">
      <ResearchLauncher />

      {(positions.length > 0 || watchlist.length > 0) && (
        <MarketSnapshot positions={positions} watchlist={watchlist} />
      )}

      <section className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border shadow-sm lg:grid-cols-4">
        <StatCard
          icon={Building2}
          value={stats.companies}
          label={<T id="companyUniverse" />}
          detail={
            <>
              {stats.activeThemes} <T id="activeResearch" />
            </>
          }
        />
        <StatCard
          icon={BookOpen}
          value={stats.sources}
          label={<T id="knowledgeBase" />}
          detail={
            <>
              {stats.notes} <T id="notesCount" />
            </>
          }
        />
        <StatCard
          icon={Network}
          value={stats.relations}
          label={<T id="structuredNetwork" />}
          detail={<T id="graphConnections" />}
        />
        <StatCard
          icon={ShieldAlert}
          value={`${stats.averageCoverage} %`}
          label={<T id="researchCoverage" />}
          detail={
            <>
              {stats.openRisks} <T id="activeRisks" />
            </>
          }
        />
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="space-y-3 lg:col-span-8">
          <SectionHeader
            title={<T id="priorities" />}
            help={<T id="prioritiesHelp" />}
            href="/companies"
            link={<T id="allCompanies" />}
          />
          <Card className="overflow-hidden">
            {researchQueue.length === 0 ? (
              <p className="px-4 py-8 text-sm text-text-faint">
                <T id="noPriority" />
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {researchQueue.slice(0, 5).map((item) => (
                  <li key={item.id}>
                    <Link
                      href={actionHref(item.id, item.nextAction)}
                      className="group block px-4 py-3.5 transition-colors hover:bg-surface-2 sm:px-5"
                    >
                      <div className="flex flex-wrap items-start gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="truncate text-sm font-semibold text-text">
                              {item.name}
                            </span>
                            {item.ticker && (
                              <span className="text-xs text-text-faint">{item.ticker}</span>
                            )}
                            <CompanyStatusBadge status={item.status} />
                            <ConvictionBadge conviction={item.conviction} />
                          </div>
                          <div className="mt-2 flex items-center gap-3">
                            <div className="h-1.5 min-w-24 flex-1 overflow-hidden rounded-full bg-surface-2">
                              <div
                                className="h-full rounded-full bg-accent transition-[width]"
                                style={{ width: `${item.score}%` }}
                              />
                            </div>
                            <span className="text-[11px] tabular-nums text-text-faint">
                              {item.score}% <T id="coverage" />
                            </span>
                          </div>
                          <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-text-faint">
                            <span>
                              {item.counts.sources} <T id="sourcesShort" />
                            </span>
                            <span>
                              {item.counts.relations} <T id="relationsShort" />
                            </span>
                          </div>
                        </div>
                        <div className="flex max-w-full items-center gap-2 rounded-lg border border-accent/20 bg-accent-soft/45 px-3 py-2 text-xs font-medium text-text sm:max-w-[44%]">
                          <LocalizedText copy={nextActionCopy[item.nextAction]} />
                          <ArrowRight
                            size={13}
                            className="flex-shrink-0 text-accent transition-transform group-hover:translate-x-0.5"
                            aria-hidden="true"
                          />
                        </div>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </section>

        <section className="space-y-3 lg:col-span-4">
          <SectionHeader title={<T id="questions" />} help={<T id="questionsHelp" />} />
          <Card className="overflow-hidden">
            {openQuestions.length === 0 ? (
              <p className="px-4 py-8 text-sm text-text-faint">
                <T id="noQuestions" />
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {openQuestions.slice(0, 4).map((item) => (
                  <li key={item.id}>
                    <Link
                      href={item.href}
                      className="group flex items-start gap-3 px-4 py-3 transition-colors hover:bg-surface-2"
                    >
                      <FileQuestion
                        size={15}
                        className="mt-0.5 flex-shrink-0 text-accent"
                        aria-hidden="true"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="line-clamp-2 block text-sm leading-relaxed text-text">
                          {item.question}
                        </span>
                        <span className="mt-1 block truncate text-[11px] text-text-faint">
                          {item.entity}
                        </span>
                      </span>
                      <ArrowRight
                        size={13}
                        className="mt-1 flex-shrink-0 text-text-faint opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-100"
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

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <section className="space-y-3 lg:col-span-2">
          <SectionHeader
            title={<T id="signals" />}
            help={<T id="signalsHelp" />}
            href="/companies"
            link={<T id="allRisks" />}
          />
          <Card className="overflow-hidden">
            <ul className="divide-y divide-border">
              {riskSignals.slice(0, 4).map((risk) => (
                <li key={risk.id}>
                  <Link
                    href={`/companies/${risk.companyId}?tab=risques`}
                    className="flex items-start gap-3 px-4 py-3 transition-colors hover:bg-surface-2"
                  >
                    <ShieldAlert
                      size={15}
                      className="mt-0.5 flex-shrink-0 text-negative"
                      aria-hidden="true"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 block text-sm font-medium text-text">
                        {risk.title}
                      </span>
                      <span className="mt-1 block truncate text-xs text-text-faint">
                        {risk.company.name}
                      </span>
                    </span>
                    <div className="flex flex-shrink-0 gap-1">
                      <Badge tone={riskTone(risk.probability)}>
                        P {risk.probability.slice(0, 1)}
                      </Badge>
                      <Badge tone={riskTone(risk.impact)}>I {risk.impact.slice(0, 1)}</Badge>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        </section>

        <section className="space-y-3 lg:col-span-3">
          <SectionHeader
            title={<T id="sourceInbox" />}
            help={<T id="sourceInboxHelp" />}
            href="/sources"
            link={<T id="allSources" />}
          />
          <Card className="overflow-hidden">
            {sourceInbox.length === 0 ? (
              <p className="px-4 py-8 text-sm text-text-faint">
                <T id="noSources" />
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {sourceInbox.slice(0, 4).map((source) => (
                  <li key={source.id}>
                    <Link
                      href={`/sources?source=${encodeURIComponent(source.id)}`}
                      className="flex items-start gap-3 px-4 py-3 transition-colors hover:bg-surface-2"
                    >
                      <BookOpen
                        size={15}
                        className="mt-0.5 flex-shrink-0 text-accent"
                        aria-hidden="true"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="line-clamp-2 block text-sm font-medium text-text">
                          {source.title}
                        </span>
                        <span className="mt-1 block truncate text-xs text-text-faint">
                          {source.company?.name ?? source.theme?.name ?? source.note?.title ?? "—"}
                        </span>
                      </span>
                      <Badge tone="neutral">
                        <LocalizedText copy={sourceReasonCopy[source.reason]} />
                      </Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </section>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="space-y-3 lg:col-span-5">
          <SectionHeader
            title={<T id="activeThemes" />}
            href="/themes"
            link={<T id="allThemes" />}
          />
          <Card className="overflow-hidden">
            <ul className="divide-y divide-border">
              {activeThemes.slice(0, 4).map((theme) => (
                <li key={theme.id}>
                  <Link
                    href={`/themes/${theme.id}`}
                    className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-surface-2"
                  >
                    <Layers
                      size={15}
                      className="flex-shrink-0 text-text-faint"
                      aria-hidden="true"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-sm font-medium text-text">{theme.name}</span>
                        <ThemeStatusBadge status={theme.status} />
                      </span>
                      <span className="mt-1 block truncate text-xs text-text-faint">
                        {theme.companyCount} <T id="companiesCount" /> · {theme._count.notes} notes
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        </section>

        <section className="space-y-3 lg:col-span-7">
          <SectionHeader title={<T id="recent" />} />
          <Card className="overflow-hidden">
            <ul className="divide-y divide-border">
              {recent.slice(0, 5).map((item) => {
                const meta = activityMeta[item.kind];
                const Icon = meta.icon;
                return (
                  <li key={`${item.kind}-${item.id}`}>
                    <Link
                      href={item.href}
                      className="group flex items-center gap-3 px-4 py-3 transition-colors hover:bg-surface-2"
                    >
                      <span className="grid h-8 w-8 flex-shrink-0 place-items-center rounded-md border border-border bg-surface-2 text-text-faint">
                        <Icon size={14} aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-text">
                          {item.name}
                        </span>
                        <span className="mt-0.5 flex items-center gap-2 text-[11px] text-text-faint">
                          <LocalizedText copy={meta.label} />
                          <span>·</span>
                          <Clock3 size={11} aria-hidden="true" />
                          <LocalizedRelativeDate value={item.updatedAt} />
                        </span>
                      </span>
                      <ArrowRight
                        size={13}
                        className="text-text-faint opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-100"
                        aria-hidden="true"
                      />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Card>
        </section>
      </div>
    </div>
  );
}
