"use client";

import * as React from "react";

export type Locale = "fr" | "en" | "de";

const fr = {
  overview: "Vue d'ensemble",
  graph: "Graphe",
  companies: "Entreprises",
  portfolio: "Portefeuille",
  watchlist: "Liste de suivi",
  themes: "Thèmes",
  notes: "Notes",
  exportData: "Exporter les données",
  settings: "Paramètres",
  lightMode: "Mode clair",
  darkMode: "Mode sombre",
  switchToLight: "Passer en mode clair",
  switchToDark: "Passer en mode sombre",
  collapseSidebar: "Replier la barre latérale",
  expandSidebar: "Déplier la barre latérale",
  search: "Rechercher…",
  openSearch: "Ouvrir la recherche globale",
  company: "Entreprise",
  newNote: "Nouvelle note",
  createCompany: "Créer une entreprise",
  newCompany: "Nouvelle entreprise",
  newCompanyDescription: "Ajoute une entreprise à ta carte de recherche.",
  globalSearch: "Recherche globale",
  searchPlaceholder: "Rechercher une entreprise, une source, une thèse, un risque…",
  searchLabel: "Rechercher",
  escape: "Échap",
  startTyping: "Commence à taper pour rechercher.",
  noResults: "Aucun résultat.",
  theme: "Thème",
  note: "Note",
  loadingPage: "Chargement de la page…",
  settingsSubtitle: "Export, sauvegarde et informations sur ta base de données.",
  language: "Langue",
  interfaceLanguage: "Langue de l’interface",
  languageHelp: "Le choix est enregistré automatiquement sur cet appareil.",
  exportTitle: "Exporter les données",
  exportDescription:
    "Télécharge l’intégralité de tes données (entreprises, thèmes, notes, sources, risques, graphe) dans un fichier JSON unique.",
  downloadExport: "Télécharger l’export JSON",
  databaseTitle: "Base de données Postgres (Neon)",
  host: "Hôte",
  database: "Base",
  sources: "Sources",
  risks: "Risques",
  nodes: "Nœuds",
  relations: "Relations",
  graphs: "Graphes",
  backup: "Sauvegarde",
  backupDescription:
    "La base est hébergée sur Neon, qui assure des sauvegardes automatiques et la restauration à un instant donné (point-in-time restore) depuis son tableau de bord.",
  localBackup:
    "Pour une copie locale complète, utilise le bouton « Télécharger l’export JSON » ci-dessus, ou pg_dump avec la chaîne de connexion du projet.",
} as const;

export type TranslationKey = keyof typeof fr;

const en: Record<TranslationKey, string> = {
  overview: "Overview",
  graph: "Graph",
  companies: "Companies",
  portfolio: "Portfolio",
  watchlist: "Watchlist",
  themes: "Themes",
  notes: "Notes",
  exportData: "Export data",
  settings: "Settings",
  lightMode: "Light mode",
  darkMode: "Dark mode",
  switchToLight: "Switch to light mode",
  switchToDark: "Switch to dark mode",
  collapseSidebar: "Collapse sidebar",
  expandSidebar: "Expand sidebar",
  search: "Search…",
  openSearch: "Open global search",
  company: "Company",
  newNote: "New note",
  createCompany: "Create a company",
  newCompany: "New company",
  newCompanyDescription: "Add a company to your research map.",
  globalSearch: "Global search",
  searchPlaceholder: "Search for a company, source, thesis, or risk…",
  searchLabel: "Search",
  escape: "Esc",
  startTyping: "Start typing to search.",
  noResults: "No results.",
  theme: "Theme",
  note: "Note",
  loadingPage: "Loading page…",
  settingsSubtitle: "Export, backups, and information about your database.",
  language: "Language",
  interfaceLanguage: "Interface language",
  languageHelp: "Your choice is saved automatically on this device.",
  exportTitle: "Export data",
  exportDescription:
    "Download all your data (companies, themes, notes, sources, risks, and graph) in a single JSON file.",
  downloadExport: "Download JSON export",
  databaseTitle: "Postgres database (Neon)",
  host: "Host",
  database: "Database",
  sources: "Sources",
  risks: "Risks",
  nodes: "Nodes",
  relations: "Relations",
  graphs: "Graphs",
  backup: "Backup",
  backupDescription:
    "The database is hosted on Neon, which provides automatic backups and point-in-time restore from its dashboard.",
  localBackup:
    "For a complete local copy, use the “Download JSON export” button above, or pg_dump with the project connection string.",
};

const de: Record<TranslationKey, string> = {
  overview: "Übersicht",
  graph: "Graph",
  companies: "Unternehmen",
  portfolio: "Portfolio",
  watchlist: "Beobachtungsliste",
  themes: "Themen",
  notes: "Notizen",
  exportData: "Daten exportieren",
  settings: "Einstellungen",
  lightMode: "Heller Modus",
  darkMode: "Dunkler Modus",
  switchToLight: "Zum hellen Modus wechseln",
  switchToDark: "Zum dunklen Modus wechseln",
  collapseSidebar: "Seitenleiste einklappen",
  expandSidebar: "Seitenleiste ausklappen",
  search: "Suchen…",
  openSearch: "Globale Suche öffnen",
  company: "Unternehmen",
  newNote: "Neue Notiz",
  createCompany: "Unternehmen erstellen",
  newCompany: "Neues Unternehmen",
  newCompanyDescription: "Füge deiner Recherchekarte ein Unternehmen hinzu.",
  globalSearch: "Globale Suche",
  searchPlaceholder: "Unternehmen, Quelle, These oder Risiko suchen…",
  searchLabel: "Suchen",
  escape: "Esc",
  startTyping: "Tippe etwas ein, um zu suchen.",
  noResults: "Keine Ergebnisse.",
  theme: "Thema",
  note: "Notiz",
  loadingPage: "Seite wird geladen…",
  settingsSubtitle: "Export, Sicherungen und Informationen zu deiner Datenbank.",
  language: "Sprache",
  interfaceLanguage: "Sprache der Benutzeroberfläche",
  languageHelp: "Die Auswahl wird automatisch auf diesem Gerät gespeichert.",
  exportTitle: "Daten exportieren",
  exportDescription:
    "Lade alle Daten (Unternehmen, Themen, Notizen, Quellen, Risiken und Graph) in einer einzigen JSON-Datei herunter.",
  downloadExport: "JSON-Export herunterladen",
  databaseTitle: "Postgres-Datenbank (Neon)",
  host: "Host",
  database: "Datenbank",
  sources: "Quellen",
  risks: "Risiken",
  nodes: "Knoten",
  relations: "Beziehungen",
  graphs: "Graphen",
  backup: "Sicherung",
  backupDescription:
    "Die Datenbank wird bei Neon gehostet. Dort stehen automatische Sicherungen und eine zeitpunktgenaue Wiederherstellung im Dashboard zur Verfügung.",
  localBackup:
    "Für eine vollständige lokale Kopie nutze oben „JSON-Export herunterladen“ oder pg_dump mit der Verbindungszeichenfolge des Projekts.",
};

const dictionaries: Record<Locale, Record<TranslationKey, string>> = { fr, en, de };
const STORAGE_KEY = "gootm-language";

function isLocale(value: string | null): value is Locale {
  return value === "fr" || value === "en" || value === "de";
}

interface LanguageContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: TranslationKey) => string;
}

const LanguageContext = React.createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = React.useState<Locale>("fr");

  const applyLocale = React.useCallback((nextLocale: Locale) => {
    setLocaleState(nextLocale);
    document.documentElement.lang = nextLocale;
    window.localStorage.setItem(STORAGE_KEY, nextLocale);
    document.cookie = `${STORAGE_KEY}=${nextLocale}; path=/; max-age=31536000; samesite=lax`;
  }, []);

  React.useEffect(() => {
    const savedLocale = window.localStorage.getItem(STORAGE_KEY);
    if (isLocale(savedLocale)) applyLocale(savedLocale);
  }, [applyLocale]);

  const value = React.useMemo<LanguageContextValue>(
    () => ({
      locale,
      setLocale: applyLocale,
      t: (key) => dictionaries[locale][key],
    }),
    [applyLocale, locale]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = React.useContext(LanguageContext);
  if (!context) throw new Error("useLanguage must be used inside LanguageProvider");
  return context;
}
