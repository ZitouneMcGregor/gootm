import type { Confidence, Prisma, Source, SourceType } from "@prisma/client";
import { prisma } from "./prisma";
import { cachedQuery, TAG } from "./cache";

const SOURCE_TYPES: SourceType[] = [
  "RAPPORT_ANNUEL",
  "PRESENTATION_INVESTISSEURS",
  "PUBLICATION_FINANCIERE",
  "ARTICLE",
  "VIDEO",
  "PODCAST",
  "RAPPORT_SECTORIEL",
  "AUTRE",
];

const CONFIDENCE_LEVELS: Confidence[] = ["FAIBLE", "MOYENNE", "FORTE"];

export interface SourceLibraryFilters {
  q?: string;
  type?: string;
  confidence?: string;
}

export interface SourceLibraryItem extends Source {
  company: { id: string; name: string } | null;
  theme: { id: string; name: string } | null;
  note: { id: string; title: string } | null;
}

export interface SourceLibraryStats {
  total: number;
  linked: number;
  unlinked: number;
  withAnalysis: number;
  withUrl: number;
  highConfidence: number;
  companiesCovered: number;
  themesCovered: number;
}

export interface SourceLibraryOption {
  value: string;
  label: string;
}

export interface SourceLibraryOptions {
  companies: SourceLibraryOption[];
  themes: SourceLibraryOption[];
  notes: SourceLibraryOption[];
}

function isSourceType(value: string | undefined): value is SourceType {
  return !!value && SOURCE_TYPES.includes(value as SourceType);
}

function isConfidence(value: string | undefined): value is Confidence {
  return !!value && CONFIDENCE_LEVELS.includes(value as Confidence);
}

/**
 * Bibliothèque personnelle de publications et sources.
 *
 * La liste filtrée, les indicateurs de couverture et toutes les options
 * d'association sont chargés ensemble afin que la page reste cohérente après
 * chaque création ou modification.
 */
export const getSourceLibrary = cachedQuery(
  "getSourceLibrary",
  [TAG.sources, TAG.companies, TAG.themes, TAG.notes],
  async (
    userId,
    filters: SourceLibraryFilters = {}
  ): Promise<{
    sources: SourceLibraryItem[];
    stats: SourceLibraryStats;
    options: SourceLibraryOptions;
  }> => {
  const where: Prisma.SourceWhereInput = { userId };
  const query = filters.q?.trim();

  if (query) {
    where.OR = [
      { title: { contains: query, mode: "insensitive" } },
      { url: { contains: query, mode: "insensitive" } },
      { author: { contains: query, mode: "insensitive" } },
      { comment: { contains: query, mode: "insensitive" } },
      { company: { name: { contains: query, mode: "insensitive" } } },
      {
        company: {
          research: {
            some: { userId, customName: { contains: query, mode: "insensitive" } },
          },
        },
      },
      { theme: { userId, name: { contains: query, mode: "insensitive" } } },
      { note: { userId, title: { contains: query, mode: "insensitive" } } },
    ];
  }
  if (isSourceType(filters.type)) where.type = filters.type;
  if (isConfidence(filters.confidence)) where.confidence = filters.confidence;

  const [rows, coverageRows, companyRows, themeRows, noteRows] = await Promise.all([
    prisma.source.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      include: {
        company: {
          select: {
            id: true,
            name: true,
            userId: true,
            research: {
              where: { userId },
              select: { customName: true },
              take: 1,
            },
          },
        },
        theme: { select: { id: true, name: true, userId: true } },
        note: { select: { id: true, title: true, userId: true } },
      },
    }),
    prisma.source.findMany({
      where: { userId },
      select: {
        companyId: true,
        themeId: true,
        noteId: true,
        comment: true,
        url: true,
        confidence: true,
      },
    }),
    prisma.userCompany.findMany({
      where: { userId },
      select: {
        customName: true,
        company: { select: { id: true, name: true } },
      },
    }),
    prisma.theme.findMany({
      where: { userId },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    prisma.note.findMany({
      where: { userId },
      orderBy: { updatedAt: "desc" },
      select: { id: true, title: true },
    }),
  ]);

  const sources: SourceLibraryItem[] = rows.map((row) => ({
    ...row,
    company:
      row.company && (row.company.userId === null || row.company.userId === userId)
        ? {
            id: row.company.id,
            name: row.company.research[0]?.customName ?? row.company.name,
          }
        : null,
    theme: row.theme?.userId === userId ? { id: row.theme.id, name: row.theme.name } : null,
    note: row.note?.userId === userId ? { id: row.note.id, title: row.note.title } : null,
  }));

  const linked = coverageRows.filter(
    (source) => source.companyId || source.themeId || source.noteId
  ).length;
  const stats: SourceLibraryStats = {
    total: coverageRows.length,
    linked,
    unlinked: coverageRows.length - linked,
    withAnalysis: coverageRows.filter((source) => !!source.comment?.trim()).length,
    withUrl: coverageRows.filter((source) => !!source.url).length,
    highConfidence: coverageRows.filter((source) => source.confidence === "FORTE").length,
    companiesCovered: new Set(
      coverageRows.map((source) => source.companyId).filter((id): id is string => !!id)
    ).size,
    themesCovered: new Set(
      coverageRows.map((source) => source.themeId).filter((id): id is string => !!id)
    ).size,
  };

  const options: SourceLibraryOptions = {
    companies: companyRows
      .map((row) => ({
        value: row.company.id,
        label: row.customName ?? row.company.name,
      }))
      .sort((a, b) => a.label.localeCompare(b.label, "fr")),
    themes: themeRows.map((row) => ({ value: row.id, label: row.name })),
    notes: noteRows.map((row) => ({ value: row.id, label: row.title })),
  };

  return { sources, stats, options };
  }
);
