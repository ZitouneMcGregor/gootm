import type { Locale } from "./LanguageProvider";

type Labels = Record<string, string>;
type LocalizedLabels = Record<Locale, Labels>;

export const companyStatusLabels: LocalizedLabels = {
  fr: {
    A_DECOUVRIR: "À découvrir",
    EN_RECHERCHE: "En recherche",
    A_SURVEILLER: "À surveiller",
    THESE_COMPLETE: "Thèse complète",
    REJETEE: "Rejetée",
    EN_PORTEFEUILLE: "En portefeuille",
  },
  en: {
    A_DECOUVRIR: "To discover",
    EN_RECHERCHE: "Researching",
    A_SURVEILLER: "Watch",
    THESE_COMPLETE: "Thesis complete",
    REJETEE: "Rejected",
    EN_PORTEFEUILLE: "In portfolio",
  },
  de: {
    A_DECOUVRIR: "Zu entdecken",
    EN_RECHERCHE: "In Recherche",
    A_SURVEILLER: "Beobachten",
    THESE_COMPLETE: "These vollständig",
    REJETEE: "Abgelehnt",
    EN_PORTEFEUILLE: "Im Portfolio",
  },
};

export const convictionLabels: LocalizedLabels = {
  fr: { NON_DEFINIE: "Non définie", FAIBLE: "Faible", MOYENNE: "Moyenne", FORTE: "Forte" },
  en: { NON_DEFINIE: "Not set", FAIBLE: "Low", MOYENNE: "Medium", FORTE: "High" },
  de: { NON_DEFINIE: "Nicht festgelegt", FAIBLE: "Niedrig", MOYENNE: "Mittel", FORTE: "Hoch" },
};

export const themeStatusLabels: LocalizedLabels = {
  fr: { IDEE: "Idée", EN_RECHERCHE: "En recherche", ACTIF: "Actif", ARCHIVE: "Archivé" },
  en: { IDEE: "Idea", EN_RECHERCHE: "Researching", ACTIF: "Active", ARCHIVE: "Archived" },
  de: { IDEE: "Idee", EN_RECHERCHE: "In Recherche", ACTIF: "Aktiv", ARCHIVE: "Archiviert" },
};

export const noteTypeLabels: LocalizedLabels = {
  fr: {
    LIBRE: "Note libre",
    THESE: "Thèse",
    ANALYSE_SECTORIELLE: "Analyse sectorielle",
    RESUME_SOURCE: "Résumé de source",
    RESULTAT_TRIMESTRIEL: "Résultat trimestriel",
    IDEE: "Idée",
    QUESTION: "Question",
    JOURNAL: "Journal de recherche",
  },
  en: {
    LIBRE: "Free note",
    THESE: "Thesis",
    ANALYSE_SECTORIELLE: "Sector analysis",
    RESUME_SOURCE: "Source summary",
    RESULTAT_TRIMESTRIEL: "Quarterly results",
    IDEE: "Idea",
    QUESTION: "Question",
    JOURNAL: "Research journal",
  },
  de: {
    LIBRE: "Freie Notiz",
    THESE: "These",
    ANALYSE_SECTORIELLE: "Sektoranalyse",
    RESUME_SOURCE: "Quellenzusammenfassung",
    RESULTAT_TRIMESTRIEL: "Quartalsergebnis",
    IDEE: "Idee",
    QUESTION: "Frage",
    JOURNAL: "Recherchejournal",
  },
};

export const sourceTypeLabels: LocalizedLabels = {
  fr: {
    RAPPORT_ANNUEL: "Rapport annuel",
    PRESENTATION_INVESTISSEURS: "Présentation investisseurs",
    PUBLICATION_FINANCIERE: "Publication financière",
    ARTICLE: "Article",
    VIDEO: "Vidéo",
    PODCAST: "Podcast",
    RAPPORT_SECTORIEL: "Rapport sectoriel",
    AUTRE: "Autre",
  },
  en: {
    RAPPORT_ANNUEL: "Annual report",
    PRESENTATION_INVESTISSEURS: "Investor presentation",
    PUBLICATION_FINANCIERE: "Financial release",
    ARTICLE: "Article",
    VIDEO: "Video",
    PODCAST: "Podcast",
    RAPPORT_SECTORIEL: "Industry report",
    AUTRE: "Other",
  },
  de: {
    RAPPORT_ANNUEL: "Geschäftsbericht",
    PRESENTATION_INVESTISSEURS: "Investorenpräsentation",
    PUBLICATION_FINANCIERE: "Finanzmitteilung",
    ARTICLE: "Artikel",
    VIDEO: "Video",
    PODCAST: "Podcast",
    RAPPORT_SECTORIEL: "Branchenbericht",
    AUTRE: "Sonstiges",
  },
};

export const confidenceLabels: LocalizedLabels = {
  fr: { FAIBLE: "Faible", MOYENNE: "Moyenne", FORTE: "Forte" },
  en: { FAIBLE: "Low", MOYENNE: "Medium", FORTE: "High" },
  de: { FAIBLE: "Niedrig", MOYENNE: "Mittel", FORTE: "Hoch" },
};

export const nodeTypeLabels: LocalizedLabels = {
  fr: {
    ENTREPRISE: "Entreprise",
    THEME: "Thème",
    SECTEUR: "Secteur",
    TENDANCE: "Tendance",
    ORGANISATION: "Personne / Organisation",
    SOURCE: "Source",
    BLOC: "Bloc",
  },
  en: {
    ENTREPRISE: "Company",
    THEME: "Theme",
    SECTEUR: "Sector",
    TENDANCE: "Trend",
    ORGANISATION: "Person / Organisation",
    SOURCE: "Source",
    BLOC: "Block",
  },
  de: {
    ENTREPRISE: "Unternehmen",
    THEME: "Thema",
    SECTEUR: "Sektor",
    TENDANCE: "Trend",
    ORGANISATION: "Person / Organisation",
    SOURCE: "Quelle",
    BLOC: "Block",
  },
};

export const relationTypeLabels: LocalizedLabels = {
  fr: {
    FOURNIT: "fournit",
    CLIENT_DE: "client de",
    CONCURRENT_DE: "concurrent de",
    PARTENAIRE_DE: "partenaire de",
    APPARTIENT_AU_SECTEUR: "appartient au secteur",
    EXPOSE_A: "exposé à",
    BENEFICIE_DE: "bénéficie de",
    DEPEND_DE: "dépend de",
    MENTIONNE_DANS: "mentionné dans",
    LIE_A: "lié à",
  },
  en: {
    FOURNIT: "supplies",
    CLIENT_DE: "customer of",
    CONCURRENT_DE: "competitor of",
    PARTENAIRE_DE: "partner of",
    APPARTIENT_AU_SECTEUR: "belongs to sector",
    EXPOSE_A: "exposed to",
    BENEFICIE_DE: "benefits from",
    DEPEND_DE: "depends on",
    MENTIONNE_DANS: "mentioned in",
    LIE_A: "linked to",
  },
  de: {
    FOURNIT: "beliefert",
    CLIENT_DE: "Kunde von",
    CONCURRENT_DE: "Wettbewerber von",
    PARTENAIRE_DE: "Partner von",
    APPARTIENT_AU_SECTEUR: "gehört zum Sektor",
    EXPOSE_A: "exponiert gegenüber",
    BENEFICIE_DE: "profitiert von",
    DEPEND_DE: "abhängig von",
    MENTIONNE_DANS: "erwähnt in",
    LIE_A: "verbunden mit",
  },
};

export const relationStrengthLabels: LocalizedLabels = {
  fr: { DIRECTE: "Directe", INDIRECTE: "Indirecte" },
  en: { DIRECTE: "Direct", INDIRECTE: "Indirect" },
  de: { DIRECTE: "Direkt", INDIRECTE: "Indirekt" },
};

export const graphViewLabels: LocalizedLabels = {
  fr: {
    all: "Vue complète",
    supply: "Chaîne de valeur",
    competition: "Concurrence",
    partnership: "Partenariat",
    exposure: "Exposition",
    context: "Contexte",
  },
  en: {
    all: "Full view",
    supply: "Value chain",
    competition: "Competition",
    partnership: "Partnership",
    exposure: "Exposure",
    context: "Context",
  },
  de: {
    all: "Gesamtansicht",
    supply: "Wertschöpfungskette",
    competition: "Wettbewerb",
    partnership: "Partnerschaft",
    exposure: "Exposition",
    context: "Kontext",
  },
};

export function labelFor(labels: LocalizedLabels, locale: Locale, value: string) {
  return labels[locale][value] ?? value;
}
