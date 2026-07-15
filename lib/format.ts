// lib/format.ts — formatage des montants, cours et pourcentages (fr-FR).
// Utilisable côté client comme côté serveur.

export function formatMoney(
  value: number | null | undefined,
  currency?: string | null,
  options?: { compact?: boolean }
): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  const base: Intl.NumberFormatOptions = {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  };
  if (options?.compact && Math.abs(value) >= 10_000) {
    base.notation = "compact";
    base.maximumFractionDigits = 1;
  }
  if (currency) {
    try {
      return new Intl.NumberFormat("fr-FR", {
        ...base,
        style: "currency",
        currency,
      }).format(value);
    } catch {
      // Code devise inconnu d'Intl : montant + code brut.
      return `${new Intl.NumberFormat("fr-FR", base).format(value)} ${currency}`;
    }
  }
  return new Intl.NumberFormat("fr-FR", base).format(value);
}

/** Pourcentage signé : "+1,23 %" / "−0,45 %". */
export function formatPercent(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  const formatted = new Intl.NumberFormat("fr-FR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    signDisplay: "always",
  }).format(value);
  return `${formatted} %`;
}

/** Montant signé : "+12,50" (sans devise) ou "+12,50 €". */
export function formatSignedMoney(
  value: number | null | undefined,
  currency?: string | null
): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  const sign = value > 0 ? "+" : "";
  return `${sign}${formatMoney(value, currency)}`;
}

export function formatQuantity(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 6 }).format(value);
}
