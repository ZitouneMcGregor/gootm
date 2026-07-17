import type { Company, UserCompany, CompanyStatus, Conviction } from "@prisma/client";

// ---------------------------------------------------------------------------
// Vue fusionnée d'une entreprise
// ---------------------------------------------------------------------------
// Le catalogue (Company) porte les infos générales partagées ; la fiche de
// recherche (UserCompany) porte le travail personnel et d'éventuelles
// surcharges (custom*). L'UI consomme la fusion des deux, qui garde la même
// forme que l'ancien modèle Company : les composants n'ont pas à connaître la
// séparation catalogue / recherche.

export interface CompanyView {
  /** id de l'entreprise du catalogue (utilisé dans toutes les URLs). */
  id: string;
  name: string;
  ticker: string | null;
  country: string | null;
  peaEligible: boolean | null;
  sector: string | null;
  website: string | null;
  description: string | null;

  status: CompanyStatus;
  conviction: Conviction;
  businessOverview: string | null;
  productsAndServices: string | null;
  mainCustomers: string | null;
  mainSuppliers: string | null;
  competitors: string | null;
  competitiveAdvantage: string | null;
  reasonsToFollow: string | null;
  openQuestions: string | null;
  investmentThesis: string | null;

  createdAt: Date;
  updatedAt: Date;

  /** true = entreprise privée (pas au catalogue commun). */
  isPrivate: boolean;
  /** true = l'utilisateur a une fiche de recherche sur cette entreprise. */
  isFollowed: boolean;
}

/**
 * Fusionne une entreprise du catalogue avec la fiche de recherche de
 * l'utilisateur (surcharges custom* prioritaires sur le catalogue).
 * `research` peut être absent (entreprise croisée via une position ou une
 * note, jamais suivie) : on renvoie alors des valeurs de recherche neutres.
 */
export function mergeCompanyView(
  company: Company,
  research: UserCompany | null | undefined
): CompanyView {
  return {
    id: company.id,
    name: research?.customName ?? company.name,
    ticker: company.ticker,
    country: research?.customCountry ?? company.country,
    peaEligible: research?.customPeaEligible ?? company.peaEligible,
    sector: research?.customSector ?? company.sector,
    website: research?.customWebsite ?? company.website,
    description: research?.customDescription ?? company.description,

    status: research?.status ?? "A_DECOUVRIR",
    conviction: research?.conviction ?? "NON_DEFINIE",
    businessOverview: research?.businessOverview ?? null,
    productsAndServices: research?.productsAndServices ?? null,
    mainCustomers: research?.mainCustomers ?? null,
    mainSuppliers: research?.mainSuppliers ?? null,
    competitors: research?.competitors ?? null,
    competitiveAdvantage: research?.competitiveAdvantage ?? null,
    reasonsToFollow: research?.reasonsToFollow ?? null,
    openQuestions: research?.openQuestions ?? null,
    investmentThesis: research?.investmentThesis ?? null,

    createdAt: research?.createdAt ?? company.createdAt,
    updatedAt: research?.updatedAt ?? company.updatedAt,

    isPrivate: company.userId !== null,
    isFollowed: !!research,
  };
}
