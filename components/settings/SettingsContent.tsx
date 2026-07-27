"use client";

import { Database, Download, HardDriveDownload, Languages } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Select } from "@/components/ui/Select";
import { StorageCard } from "@/components/settings/StorageCard";
import { useLanguage, type Locale, type TranslationKey } from "@/components/i18n/LanguageProvider";

interface SettingsContentProps {
  database: { host: string; name: string };
  stats: Array<{ key: TranslationKey; value: number }>;
  storage: {
    usedBytes: number;
    quotaBytes: number;
    fileCount: number;
    s3Configured: boolean;
  };
}

const languageOptions = [
  { value: "fr", label: "Français" },
  { value: "en", label: "English" },
  { value: "de", label: "Deutsch" },
];

export function SettingsContent({ database, stats, storage }: SettingsContentProps) {
  const { locale, setLocale, t } = useLanguage();
  const exportCopy = {
    fr: {
      complete: "Sauvegarde complète (.zip)",
      json: "Données seules (.json)",
      detail:
        "L’archive complète contient les données, dossiers, décisions, publications et fichiers téléversés.",
    },
    en: {
      complete: "Complete backup (.zip)",
      json: "Data only (.json)",
      detail:
        "The complete archive contains data, folders, decisions, publications, and uploaded files.",
    },
    de: {
      complete: "Vollständige Sicherung (.zip)",
      json: "Nur Daten (.json)",
      detail:
        "Das vollständige Archiv enthält Daten, Ordner, Entscheidungen, Veröffentlichungen und hochgeladene Dateien.",
    },
  }[locale];

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 p-6">
      <PageHeader title={t("settings")} subtitle={t("settingsSubtitle")} />

      <Card>
        <CardHeader className="flex items-center gap-2">
          <Languages size={16} className="text-text-muted" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-text">{t("language")}</h2>
        </CardHeader>
        <CardBody className="max-w-md space-y-2">
          <label htmlFor="interface-language" className="block text-sm font-medium text-text">
            {t("interfaceLanguage")}
          </label>
          <Select
            id="interface-language"
            value={locale}
            onChange={(event) => setLocale(event.target.value as Locale)}
            options={languageOptions}
          />
          <p className="text-xs text-text-faint">{t("languageHelp")}</p>
        </CardBody>
      </Card>

      <Card>
        <CardHeader className="flex items-center gap-2">
          <Download size={16} className="text-text-muted" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-text">{t("exportTitle")}</h2>
        </CardHeader>
        <CardBody className="space-y-3">
          <p className="text-sm text-text-muted">{t("exportDescription")}</p>
          <p className="text-xs text-text-faint">{exportCopy.detail}</p>
          <div className="flex flex-wrap gap-2">
            <a
              href="/api/export/archive"
              className="inline-flex h-9 items-center gap-2 rounded-md border border-accent/60 bg-accent/90 px-3.5 text-sm font-medium text-white transition-colors hover:bg-accent"
            >
              <HardDriveDownload size={15} aria-hidden="true" /> {exportCopy.complete}
            </a>
            <a
              href="/api/export"
              className="inline-flex h-9 items-center gap-2 rounded-md border border-border bg-surface-2 px-3.5 text-sm font-medium text-text transition-colors hover:border-border-strong"
            >
              <Download size={15} aria-hidden="true" /> {exportCopy.json}
            </a>
          </div>
        </CardBody>
      </Card>

      <StorageCard
        usedBytes={storage.usedBytes}
        quotaBytes={storage.quotaBytes}
        fileCount={storage.fileCount}
        s3Configured={storage.s3Configured}
      />

      <Card>
        <CardHeader className="flex items-center gap-2">
          <Database size={16} className="text-text-muted" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-text">{t("databaseTitle")}</h2>
        </CardHeader>
        <CardBody className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <p className="mb-1 text-xs uppercase tracking-wide text-text-faint">{t("host")}</p>
              <code className="block overflow-x-auto rounded-md border border-border bg-surface-2 px-3 py-2 text-xs text-text">
                {database.host}
              </code>
            </div>
            <div>
              <p className="mb-1 text-xs uppercase tracking-wide text-text-faint">
                {t("database")}
              </p>
              <code className="block overflow-x-auto rounded-md border border-border bg-surface-2 px-3 py-2 text-xs text-text">
                {database.name}
              </code>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {stats.map((stat) => (
              <div
                key={stat.key}
                className="rounded-md border border-border bg-surface-2 px-3 py-2"
              >
                <div className="text-lg font-semibold text-text">{stat.value}</div>
                <div className="text-xs text-text-faint">{t(stat.key)}</div>
              </div>
            ))}
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader className="flex items-center gap-2">
          <HardDriveDownload size={16} className="text-text-muted" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-text">{t("backup")}</h2>
        </CardHeader>
        <CardBody className="space-y-3 text-sm text-text-muted">
          <p>{t("backupDescription")}</p>
          <p className="text-xs text-text-faint">{t("localBackup")}</p>
        </CardBody>
      </Card>
    </div>
  );
}
