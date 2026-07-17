"use client";

import { HardDrive } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { cn } from "@/lib/utils";

function formatBytes(bytes: number, locale: string): string {
  if (bytes < 1024 * 1024) {
    return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(bytes / 1024)} Ko`;
  }
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(bytes / 1024 / 1024)} Mo`;
}

/** Jauge d'espace de stockage utilisé par les images téléversées. */
export function StorageCard({
  usedBytes,
  quotaBytes,
  fileCount,
  s3Configured,
}: {
  usedBytes: number;
  quotaBytes: number;
  fileCount: number;
  s3Configured: boolean;
}) {
  const { locale } = useLanguage();
  const copy = {
    fr: {
      title: "Stockage des images",
      usage: (used: string, quota: string) => `${used} utilisés sur ${quota}`,
      files: (n: number) => (n === 1 ? "1 fichier" : `${n} fichiers`),
      driverS3: "Stockage : bucket S3 / R2 configuré.",
      driverLocal:
        "Stockage : disque local (dossier .uploads). Configure un bucket S3/R2 via les variables S3_* pour la production.",
      almostFull: "Quota bientôt atteint — supprime des notes avec images pour libérer de l'espace.",
    },
    en: {
      title: "Image storage",
      usage: (used: string, quota: string) => `${used} used of ${quota}`,
      files: (n: number) => (n === 1 ? "1 file" : `${n} files`),
      driverS3: "Storage: S3 / R2 bucket configured.",
      driverLocal:
        "Storage: local disk (.uploads folder). Set the S3_* environment variables to use an S3/R2 bucket in production.",
      almostFull: "Quota almost reached — delete notes with images to free up space.",
    },
    de: {
      title: "Bildspeicher",
      usage: (used: string, quota: string) => `${used} von ${quota} belegt`,
      files: (n: number) => (n === 1 ? "1 Datei" : `${n} Dateien`),
      driverS3: "Speicher: S3-/R2-Bucket konfiguriert.",
      driverLocal:
        "Speicher: lokale Festplatte (.uploads). Für die Produktion die S3_*-Umgebungsvariablen setzen.",
      almostFull: "Kontingent fast erreicht — lösche Notizen mit Bildern, um Platz freizugeben.",
    },
  }[locale];

  const ratio = quotaBytes > 0 ? Math.min(1, usedBytes / quotaBytes) : 0;
  const percent = Math.round(ratio * 100);
  const warning = ratio >= 0.85;
  const intlLocale = { fr: "fr-FR", en: "en-US", de: "de-DE" }[locale];

  return (
    <Card>
      <CardHeader className="flex items-center gap-2">
        <HardDrive size={16} className="text-text-muted" aria-hidden="true" />
        <h2 className="text-sm font-semibold text-text">{copy.title}</h2>
      </CardHeader>
      <CardBody className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <span className="text-sm font-medium text-text">
            {copy.usage(formatBytes(usedBytes, intlLocale), formatBytes(quotaBytes, intlLocale))}
          </span>
          <span className="text-xs text-text-faint">
            {copy.files(fileCount)} · {percent}%
          </span>
        </div>
        <div
          role="progressbar"
          aria-valuenow={percent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={copy.title}
          className="h-2.5 overflow-hidden rounded-full bg-surface-2"
        >
          <div
            className={cn(
              "h-full rounded-full transition-[width] duration-500",
              warning ? "bg-negative" : "bg-accent"
            )}
            style={{ width: `${Math.max(percent, usedBytes > 0 ? 2 : 0)}%` }}
          />
        </div>
        {warning && <p className="text-xs font-medium text-negative">{copy.almostFull}</p>}
        <p className="text-xs text-text-faint">
          {s3Configured ? copy.driverS3 : copy.driverLocal}
        </p>
      </CardBody>
    </Card>
  );
}
