// Libellés lisibles (FR) pour les enums Prisma + métadonnées d'affichage.

export const COMPANY_STATUS_LABELS: Record<string, string> = {
  A_DECOUVRIR: "À découvrir",
  EN_RECHERCHE: "En recherche",
  A_SURVEILLER: "À surveiller",
  THESE_COMPLETE: "Thèse complète",
  REJETEE: "Rejetée",
  EN_PORTEFEUILLE: "En portefeuille",
};

export const COMPANY_STATUS_TONE: Record<string, "neutral" | "accent" | "positive" | "negative"> = {
  A_DECOUVRIR: "neutral",
  EN_RECHERCHE: "accent",
  A_SURVEILLER: "accent",
  THESE_COMPLETE: "positive",
  REJETEE: "negative",
  EN_PORTEFEUILLE: "positive",
};

export const CONVICTION_LABELS: Record<string, string> = {
  NON_DEFINIE: "Non définie",
  FAIBLE: "Faible",
  MOYENNE: "Moyenne",
  FORTE: "Forte",
};

export const THEME_STATUS_LABELS: Record<string, string> = {
  IDEE: "Idée",
  EN_RECHERCHE: "En recherche",
  ACTIF: "Actif",
  ARCHIVE: "Archivé",
};

export const THEME_STATUS_TONE: Record<string, "neutral" | "accent" | "positive" | "negative"> = {
  IDEE: "neutral",
  EN_RECHERCHE: "accent",
  ACTIF: "positive",
  ARCHIVE: "neutral",
};

export const NOTE_TYPE_LABELS: Record<string, string> = {
  LIBRE: "Note libre",
  THESE: "Thèse",
  ANALYSE_SECTORIELLE: "Analyse sectorielle",
  RESUME_SOURCE: "Résumé de source",
  RESULTAT_TRIMESTRIEL: "Résultat trimestriel",
  IDEE: "Idée",
  QUESTION: "Question",
  JOURNAL: "Journal de recherche",
};

export const SOURCE_TYPE_LABELS: Record<string, string> = {
  RAPPORT_ANNUEL: "Rapport annuel",
  PRESENTATION_INVESTISSEURS: "Présentation investisseurs",
  PUBLICATION_FINANCIERE: "Publication financière",
  ARTICLE: "Article",
  VIDEO: "Vidéo",
  PODCAST: "Podcast",
  RAPPORT_SECTORIEL: "Rapport sectoriel",
  AUTRE: "Autre",
};

export const CONFIDENCE_LABELS: Record<string, string> = {
  FAIBLE: "Faible",
  MOYENNE: "Moyenne",
  FORTE: "Forte",
};

export const RISK_LEVEL_LABELS: Record<string, string> = {
  FAIBLE: "Faible",
  MOYEN: "Moyen",
  FORT: "Fort",
};

export const RISK_STATUS_LABELS: Record<string, string> = {
  ACTIF: "Actif",
  RESOLU: "Résolu",
};

export const NODE_TYPE_LABELS: Record<string, string> = {
  ENTREPRISE: "Entreprise",
  THEME: "Thème",
  SECTEUR: "Secteur",
  TENDANCE: "Tendance",
  ORGANISATION: "Personne / Organisation",
  SOURCE: "Source",
  BLOC: "Bloc",
};

export const RELATION_TYPE_LABELS: Record<string, string> = {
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
};

export const RELATION_STRENGTH_LABELS: Record<string, string> = {
  DIRECTE: "Directe",
  INDIRECTE: "Indirecte",
};

// Helpers d'options pour les <Select>
export function toOptions(labels: Record<string, string>) {
  return Object.entries(labels).map(([value, label]) => ({ value, label }));
}
