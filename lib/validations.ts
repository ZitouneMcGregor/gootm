import { z } from "zod";

// Enums (miroir du schéma Prisma, sous forme de tuples pour z.enum)
export const companyStatusEnum = z.enum([
  "A_DECOUVRIR",
  "EN_RECHERCHE",
  "A_SURVEILLER",
  "THESE_COMPLETE",
  "REJETEE",
  "EN_PORTEFEUILLE",
]);

export const convictionEnum = z.enum(["NON_DEFINIE", "FAIBLE", "MOYENNE", "FORTE"]);
export const decisionActionEnum = z.enum(["BUY", "HOLD", "SELL", "REJECT"]);

export const themeStatusEnum = z.enum(["IDEE", "EN_RECHERCHE", "ACTIF", "ARCHIVE"]);

export const noteTypeEnum = z.enum([
  "LIBRE",
  "THESE",
  "ANALYSE_SECTORIELLE",
  "RESUME_SOURCE",
  "RESULTAT_TRIMESTRIEL",
  "IDEE",
  "QUESTION",
  "JOURNAL",
]);

export const sourceTypeEnum = z.enum([
  "RAPPORT_ANNUEL",
  "PRESENTATION_INVESTISSEURS",
  "PUBLICATION_FINANCIERE",
  "ARTICLE",
  "VIDEO",
  "PODCAST",
  "RAPPORT_SECTORIEL",
  "AUTRE",
]);

export const confidenceEnum = z.enum(["FAIBLE", "MOYENNE", "FORTE"]);
export const riskLevelEnum = z.enum(["FAIBLE", "MOYEN", "FORT"]);
export const riskStatusEnum = z.enum(["ACTIF", "RESOLU"]);
export const nodeTypeEnum = z.enum([
  "ENTREPRISE",
  "THEME",
  "SECTEUR",
  "TENDANCE",
  "ORGANISATION",
  "SOURCE",
  "BLOC",
]);
export const relationTypeEnum = z.enum([
  "FOURNIT",
  "CLIENT_DE",
  "CONCURRENT_DE",
  "PARTENAIRE_DE",
  "APPARTIENT_AU_SECTEUR",
  "EXPOSE_A",
  "BENEFICIE_DE",
  "DEPEND_DE",
  "MENTIONNE_DANS",
  "LIE_A",
]);
export const relationStrengthEnum = z.enum(["DIRECTE", "INDIRECTE"]);

// Champ texte optionnel : "" -> undefined
const optionalText = z
  .string()
  .trim()
  .transform((v) => (v === "" ? undefined : v))
  .optional();

const optionalUrl = z
  .string()
  .trim()
  .transform((v) => (v === "" ? undefined : v))
  .optional()
  .refine((v) => v === undefined || /^https?:\/\//.test(v), {
    message: "L'URL doit commencer par http:// ou https://",
  });

// Une date au format "YYYY-MM-DD" (champ <input type=date>) -> Date | undefined
const optionalDate = z
  .string()
  .trim()
  .transform((v) => (v === "" ? undefined : v))
  .optional()
  .refine((v) => v === undefined || !Number.isNaN(Date.parse(v)), {
    message: "Date invalide",
  })
  .transform((v) => (v === undefined ? undefined : new Date(v)));

// ---------------------------------------------------------------------------
// Company
// ---------------------------------------------------------------------------
export const companySchema = z.object({
  name: z.string().trim().min(1, "Le nom est requis"),
  ticker: optionalText,
  country: optionalText,
  peaEligible: z
    .string()
    .optional()
    .transform((value) => (value === "true" ? true : value === "false" ? false : undefined)),
  sector: optionalText,
  website: optionalUrl,
  description: optionalText,
  status: companyStatusEnum.default("A_DECOUVRIR"),
  conviction: convictionEnum.default("NON_DEFINIE"),
  businessOverview: optionalText,
  productsAndServices: optionalText,
  mainCustomers: optionalText,
  mainSuppliers: optionalText,
  competitors: optionalText,
  competitiveAdvantage: optionalText,
  reasonsToFollow: optionalText,
  openQuestions: optionalText,
  investmentThesis: optionalText,
});
export type CompanyInput = z.infer<typeof companySchema>;

// ---------------------------------------------------------------------------
// Theme
// ---------------------------------------------------------------------------
export const themeSchema = z.object({
  name: z.string().trim().min(1, "Le nom est requis"),
  description: optionalText,
  status: themeStatusEnum.default("IDEE"),
  mainHypothesis: optionalText,
  whyItMatters: optionalText,
  beneficiaries: optionalText,
  losers: optionalText,
  bottlenecks: optionalText,
  bullArguments: optionalText,
  bearArguments: optionalText,
  openQuestions: optionalText,
});
export type ThemeInput = z.infer<typeof themeSchema>;

// ---------------------------------------------------------------------------
// Note
// ---------------------------------------------------------------------------
export const noteSchema = z.object({
  title: z.string().trim().min(1, "Le titre est requis"),
  type: noteTypeEnum.default("LIBRE"),
  content: z.string().default(""),
  companyId: optionalText,
  themeId: optionalText,
  folderId: optionalText,
  tags: z.array(z.string().trim().min(1)).default([]),
});
export type NoteInput = z.infer<typeof noteSchema>;

// ---------------------------------------------------------------------------
// Source
// ---------------------------------------------------------------------------
export const sourceSchema = z.object({
  title: z.string().trim().min(1, "Le titre est requis"),
  url: optionalUrl,
  type: sourceTypeEnum.default("AUTRE"),
  author: optionalText,
  publishedAt: optionalDate,
  comment: optionalText,
  confidence: confidenceEnum.default("MOYENNE"),
  companyId: optionalText,
  themeId: optionalText,
  noteId: optionalText,
});
export type SourceInput = z.infer<typeof sourceSchema>;

// ---------------------------------------------------------------------------
// Risk
// ---------------------------------------------------------------------------
export const riskSchema = z.object({
  title: z.string().trim().min(1, "Le titre est requis"),
  description: optionalText,
  probability: riskLevelEnum.default("MOYEN"),
  impact: riskLevelEnum.default("MOYEN"),
  watchIndicators: optionalText,
  status: riskStatusEnum.default("ACTIF"),
  companyId: z.string().trim().min(1, "Entreprise requise"),
});
export type RiskInput = z.infer<typeof riskSchema>;

// ---------------------------------------------------------------------------
// GraphNode (nœud libre)
// ---------------------------------------------------------------------------
export const nodeSchema = z.object({
  label: z.string().trim().min(1, "Le libellé est requis"),
  type: nodeTypeEnum.default("TENDANCE"),
  description: optionalText,
  positionX: z.number().default(0),
  positionY: z.number().default(0),
});
export type NodeInput = z.infer<typeof nodeSchema>;

export const nodePositionSchema = z.object({
  id: z.string().min(1),
  positionX: z.number(),
  positionY: z.number(),
});

// ---------------------------------------------------------------------------
// Portefeuille & liste de suivi
// ---------------------------------------------------------------------------

// Nombre saisi dans un <input> texte : accepte la virgule décimale française.
const numberFromInput = z
  .string()
  .trim()
  .transform((v) => Number(v.replace(/\s/g, "").replace(",", ".")));

const requiredPositiveNumber = (label: string) =>
  numberFromInput.refine((v) => Number.isFinite(v) && v > 0, {
    message: `${label} doit être un nombre positif`,
  });

const optionalPositiveNumber = (label: string) =>
  z
    .string()
    .trim()
    .transform((v) => (v === "" ? undefined : Number(v.replace(/\s/g, "").replace(",", "."))))
    .optional()
    .refine((v) => v === undefined || (Number.isFinite(v) && v > 0), {
      message: `${label} doit être un nombre positif`,
    });

const decisionDate = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date invalide")
  .refine((value) => !Number.isNaN(Date.parse(`${value}T12:00:00.000Z`)), {
    message: "Date invalide",
  })
  .transform((value) => new Date(`${value}T12:00:00.000Z`));

export const decisionEntrySchema = z
  .object({
    companyId: z.string().trim().min(1, "Entreprise requise"),
    action: decisionActionEnum,
    date: decisionDate,
    price: optionalPositiveNumber("Le prix"),
    conviction: convictionEnum.default("NON_DEFINIE"),
    fairValueLow: optionalPositiveNumber("La valeur basse"),
    fairValueHigh: optionalPositiveNumber("La valeur haute"),
    rationale: z
      .string()
      .trim()
      .min(1, "La justification est requise")
      .max(20_000, "La justification est trop longue"),
    invalidants: optionalText,
    thesisSnapshot: optionalText,
  })
  .refine(
    (value) =>
      value.fairValueLow === undefined ||
      value.fairValueHigh === undefined ||
      value.fairValueLow <= value.fairValueHigh,
    {
      message: "La borne basse doit être inférieure ou égale à la borne haute",
      path: ["fairValueHigh"],
    }
  );
export type DecisionEntryInput = z.infer<typeof decisionEntrySchema>;

const symbolField = z
  .string()
  .trim()
  .min(1, "Le symbole est requis")
  .max(20, "Symbole trop long")
  .transform((v) => v.toUpperCase());

export const positionSchema = z.object({
  symbol: symbolField,
  name: z.string().trim().min(1, "Le nom est requis"),
  quantity: requiredPositiveNumber("La quantité"),
  buyPrice: requiredPositiveNumber("Le PRU"),
  buyFxRateToEur: optionalPositiveNumber("Le taux de change"),
  buyDate: optionalDate,
  note: optionalText,
  companyId: optionalText,
});
export type PositionInput = z.infer<typeof positionSchema>;

const priorityFromInput = z
  .string()
  .trim()
  .transform((value) => (value === "" ? 0 : Number(value)))
  .refine((value) => Number.isInteger(value) && value >= 0 && value <= 100, {
    message: "La priorité doit être un entier entre 0 et 100",
  });

export const watchlistItemSchema = z
  .object({
    symbol: symbolField,
    name: z.string().trim().min(1, "Le nom est requis"),
    targetPrice: optionalPositiveNumber("L'objectif de cours"),
    entryPriceLow: optionalPositiveNumber("La borne basse d'entrée"),
    entryPriceHigh: optionalPositiveNumber("La borne haute d'entrée"),
    catalyst: optionalText,
    invalidation: optionalText,
    reviewAt: optionalDate,
    priority: priorityFromInput.default("0"),
    note: optionalText,
    companyId: optionalText,
  })
  .refine(
    (value) =>
      value.entryPriceLow === undefined ||
      value.entryPriceHigh === undefined ||
      value.entryPriceLow <= value.entryPriceHigh,
    {
      message: "La borne basse doit être inférieure ou égale à la borne haute",
      path: ["entryPriceHigh"],
    }
  );
export type WatchlistItemInput = z.infer<typeof watchlistItemSchema>;

// ---------------------------------------------------------------------------
// Relation
// ---------------------------------------------------------------------------
export const relationSchema = z
  .object({
    sourceNodeId: z.string().trim().min(1, "Nœud source requis"),
    targetNodeId: z.string().trim().min(1, "Nœud cible requis"),
    type: relationTypeEnum.default("LIE_A"),
    strength: relationStrengthEnum.default("DIRECTE"),
    description: optionalText,
  })
  .refine((v) => v.sourceNodeId !== v.targetNodeId, {
    message: "Un nœud ne peut pas être relié à lui-même",
    path: ["targetNodeId"],
  });
export type RelationInput = z.infer<typeof relationSchema>;
