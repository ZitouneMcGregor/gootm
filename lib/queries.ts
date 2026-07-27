import { prisma } from "./prisma";
import type { Prisma } from "@prisma/client";
import { getCurrentUserId } from "./auth";
import { cachedQuery, TAG } from "./cache";
import { mergeCompanyView, type CompanyView } from "./company-view";

// ---------------------------------------------------------------------------
// Vue d'ensemble
// ---------------------------------------------------------------------------
export const getOverview = cachedQuery(
  "getOverview",
  [TAG.companies, TAG.themes, TAG.notes, TAG.sources, TAG.risks, TAG.graph],
  async (userId) => {
    const [
      recentResearch,
      recentThemes,
      recentNotes,
      activeThemes,
      followedResearch,
      allResearch,
      companySources,
      companyNoteCounts,
      companyRiskCounts,
      companyDecisionCounts,
      companyGraphNodes,
      activeThemeCount,
      noteCount,
      sourceCount,
      relationCount,
      openRiskCount,
      sourceInbox,
      riskSignals,
      questionThemes,
    ] = await Promise.all([
      prisma.userCompany.findMany({
        where: { userId },
        orderBy: { updatedAt: "desc" },
        take: 5,
        include: { company: true },
      }),
      prisma.theme.findMany({ where: { userId }, orderBy: { updatedAt: "desc" }, take: 5 }),
      prisma.note.findMany({
        where: { userId },
        orderBy: { updatedAt: "desc" },
        take: 5,
        include: { company: true, theme: true },
      }),
      prisma.theme.findMany({
        where: { userId, status: { in: ["ACTIF", "EN_RECHERCHE"] } },
        orderBy: { updatedAt: "desc" },
        take: 6,
        include: {
          _count: { select: { notes: true } },
          graphNodes: { where: { userId }, select: { id: true } },
        },
      }),
      prisma.userCompany.findMany({
        where: {
          userId,
          status: { in: ["EN_RECHERCHE", "A_SURVEILLER", "THESE_COMPLETE", "EN_PORTEFEUILLE"] },
        },
        orderBy: { updatedAt: "desc" },
        take: 8,
        include: { company: true },
      }),
      prisma.userCompany.findMany({
        where: { userId },
        include: { company: true },
      }),
      prisma.source.findMany({
        where: { userId, companyId: { not: null } },
        select: {
          companyId: true,
          type: true,
          publishedAt: true,
          accessedAt: true,
        },
      }),
      prisma.note.groupBy({
        by: ["companyId"],
        where: { userId, companyId: { not: null } },
        _count: { _all: true },
      }),
      prisma.risk.groupBy({
        by: ["companyId"],
        where: { userId, status: "ACTIF" },
        _count: { _all: true },
      }),
      prisma.decisionEntry.groupBy({
        by: ["companyId"],
        where: { userId },
        _count: { _all: true },
      }),
      prisma.graphNode.findMany({
        where: { userId, companyId: { not: null } },
        select: {
          companyId: true,
          _count: { select: { outgoing: true, incoming: true } },
        },
      }),
      prisma.theme.count({ where: { userId, status: { in: ["ACTIF", "EN_RECHERCHE"] } } }),
      prisma.note.count({ where: { userId } }),
      prisma.source.count({ where: { userId } }),
      prisma.relation.count({ where: { userId } }),
      prisma.risk.count({ where: { userId, status: "ACTIF" } }),
      prisma.source.findMany({
        where: {
          userId,
          OR: [{ url: null }, { comment: null }, { publishedAt: null }],
        },
        orderBy: { accessedAt: "desc" },
        take: 5,
        include: {
          company: { select: { id: true, name: true } },
          theme: { select: { id: true, name: true } },
          note: { select: { id: true, title: true } },
        },
      }),
      prisma.risk.findMany({
        where: { userId, status: "ACTIF" },
        orderBy: [{ impact: "desc" }, { probability: "desc" }, { updatedAt: "desc" }],
        take: 5,
        include: { company: { select: { id: true, name: true } } },
      }),
      prisma.theme.findMany({
        where: { userId, openQuestions: { not: null } },
        select: { id: true, name: true, openQuestions: true, updatedAt: true },
        orderBy: { updatedAt: "desc" },
        take: 8,
      }),
    ]);
    const recentCompanies = recentResearch.map((r) => mergeCompanyView(r.company, r));
    const followedCompanies = followedResearch.map((r) => mergeCompanyView(r.company, r));

    // Éléments récents fusionnés (entreprise / thème / note)
    type RecentItem = {
      id: string;
      kind: "company" | "theme" | "note";
      name: string;
      description?: string | null;
      updatedAt: Date;
      href: string;
    };
    const recent: RecentItem[] = [
      ...recentCompanies.map((c) => ({
        id: c.id,
        kind: "company" as const,
        name: c.name,
        description: c.description,
        updatedAt: c.updatedAt,
        href: `/companies/${c.id}`,
      })),
      ...recentThemes.map((t) => ({
        id: t.id,
        kind: "theme" as const,
        name: t.name,
        description: t.description,
        updatedAt: t.updatedAt,
        href: `/themes/${t.id}`,
      })),
      ...recentNotes.map((n) => ({
        id: n.id,
        kind: "note" as const,
        name: n.title,
        description: n.company?.name ?? n.theme?.name ?? null,
        updatedAt: n.updatedAt,
        href: `/notes/${n.id}`,
      })),
    ]
      .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
      .slice(0, 5);

    // Compte des entreprises liées par thème en une seule requête. L'ancienne
    // version faisait deux allers-retours SQL supplémentaires par thème.
    const themeIdByNodeId = new Map<string, string>();
    for (const theme of activeThemes) {
      for (const node of theme.graphNodes) themeIdByNodeId.set(node.id, theme.id);
    }
    const themeNodeIds = [...themeIdByNodeId.keys()];
    const themeRelations = themeNodeIds.length
      ? await prisma.relation.findMany({
          where: {
            userId,
            OR: [{ sourceNodeId: { in: themeNodeIds } }, { targetNodeId: { in: themeNodeIds } }],
          },
          select: {
            sourceNodeId: true,
            targetNodeId: true,
            sourceNode: { select: { companyId: true } },
            targetNode: { select: { companyId: true } },
          },
        })
      : [];
    const companyIdsByThemeId = new Map(activeThemes.map((theme) => [theme.id, new Set<string>()]));
    for (const relation of themeRelations) {
      const sourceThemeId = themeIdByNodeId.get(relation.sourceNodeId);
      if (sourceThemeId && relation.targetNode.companyId) {
        companyIdsByThemeId.get(sourceThemeId)?.add(relation.targetNode.companyId);
      }
      const targetThemeId = themeIdByNodeId.get(relation.targetNodeId);
      if (targetThemeId && relation.sourceNode.companyId) {
        companyIdsByThemeId.get(targetThemeId)?.add(relation.sourceNode.companyId);
      }
    }
    const themesWithCompanyCounts = activeThemes.map(({ graphNodes, ...theme }) => {
      void graphNodes;
      return {
        ...theme,
        companyCount: companyIdsByThemeId.get(theme.id)?.size ?? 0,
      };
    });

    const sourcesByCompany = new Map<string, typeof companySources>();
    for (const source of companySources) {
      if (!source.companyId) continue;
      const current = sourcesByCompany.get(source.companyId) ?? [];
      current.push(source);
      sourcesByCompany.set(source.companyId, current);
    }
    const noteCountByCompany = new Map(
      companyNoteCounts.flatMap((row) =>
        row.companyId ? ([[row.companyId, row._count._all]] as const) : []
      )
    );
    const riskCountByCompany = new Map(
      companyRiskCounts.map((row) => [row.companyId, row._count._all] as const)
    );
    const decisionCountByCompany = new Map(
      companyDecisionCounts.map((row) => [row.companyId, row._count._all] as const)
    );
    const relationCountByCompany = new Map<string, number>();
    for (const node of companyGraphNodes) {
      if (!node.companyId) continue;
      relationCountByCompany.set(
        node.companyId,
        (relationCountByCompany.get(node.companyId) ?? 0) +
          node._count.outgoing +
          node._count.incoming
      );
    }

    const primarySourceTypes = new Set([
      "RAPPORT_ANNUEL",
      "PRESENTATION_INVESTISSEURS",
      "PUBLICATION_FINANCIERE",
    ]);
    const freshCutoff = Date.now() - 548 * 24 * 60 * 60 * 1000;

    const researchItems = allResearch
      .filter((research) => research.status !== "REJETEE")
      .map((research) => {
        const company = mergeCompanyView(research.company, research);
        const companySourceRows = sourcesByCompany.get(company.id) ?? [];
        const sources = companySourceRows.length;
        const notes = noteCountByCompany.get(company.id) ?? 0;
        const risks = riskCountByCompany.get(company.id) ?? 0;
        const relations = relationCountByCompany.get(company.id) ?? 0;
        const decisions = decisionCountByCompany.get(company.id) ?? 0;
        const primarySources = companySourceRows.filter((source) =>
          primarySourceTypes.has(source.type)
        ).length;
        const freshSources = companySourceRows.filter((source) => {
          const referenceDate = source.publishedAt ?? source.accessedAt;
          return referenceDate.getTime() >= freshCutoff;
        }).length;
        const checks = [
          { done: !!company.investmentThesis?.trim(), weight: 20, action: "thesis" as const },
          {
            done: !!company.competitiveAdvantage?.trim() && !!company.reasonsToFollow?.trim(),
            weight: 10,
            action: "thesis" as const,
          },
          { done: !!company.openQuestions?.trim(), weight: 10, action: "questions" as const },
          { done: primarySources > 0, weight: 15, action: "sources" as const },
          { done: freshSources > 0, weight: 10, action: "sources" as const },
          { done: risks > 0, weight: 15, action: "risks" as const },
          { done: relations >= 2, weight: 10, action: "network" as const },
          { done: decisions > 0, weight: 10, action: "decision" as const },
        ];
        const missing = checks.find((check) => !check.done)?.action;
        const nextAction =
          missing ?? (company.status === "A_DECOUVRIR" ? ("status" as const) : ("review" as const));
        return {
          id: company.id,
          name: company.name,
          ticker: company.ticker,
          status: company.status,
          conviction: company.conviction,
          updatedAt: company.updatedAt,
          score: checks.reduce((score, check) => score + (check.done ? check.weight : 0), 0),
          nextAction,
          counts: { sources, notes, risks, relations, decisions },
        };
      });
    const researchQueue = researchItems
      .sort((a, b) => a.score - b.score || a.updatedAt.getTime() - b.updatedAt.getTime())
      .slice(0, 6);

    const openQuestions = [
      ...allResearch.flatMap((research) =>
        extractMarkdownItems(research.openQuestions).map((question) => ({
          id: `${research.companyId}-${question}`,
          question,
          entity: research.customName ?? research.company.name,
          href: `/companies/${research.companyId}`,
          updatedAt: research.updatedAt,
        }))
      ),
      ...questionThemes.flatMap((theme) =>
        extractMarkdownItems(theme.openQuestions).map((question) => ({
          id: `${theme.id}-${question}`,
          question,
          entity: theme.name,
          href: `/themes/${theme.id}`,
          updatedAt: theme.updatedAt,
        }))
      ),
    ]
      .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
      .slice(0, 6);

    const averageReadiness = researchItems.length
      ? Math.round(researchItems.reduce((sum, item) => sum + item.score, 0) / researchItems.length)
      : 0;

    return {
      recent,
      activeThemes: themesWithCompanyCounts,
      followedCompanies,
      recentNotes,
      researchQueue,
      openQuestions,
      sourceInbox: sourceInbox.map((source) => ({
        ...source,
        reason: !source.url
          ? ("no-link" as const)
          : !source.comment
            ? ("no-analysis" as const)
            : ("no-date" as const),
      })),
      riskSignals,
      stats: {
        companies: allResearch.length,
        activeThemes: activeThemeCount,
        notes: noteCount,
        sources: sourceCount,
        relations: relationCount,
        openRisks: openRiskCount,
        averageReadiness,
      },
    };
  }
);

function extractMarkdownItems(value: string | null | undefined): string[] {
  if (!value) return [];
  const listItems = value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => /^(?:[-*+]\s+|\d+[.)]\s+)/.test(line))
    .map((line) => line.replace(/^(?:[-*+]\s+|\d+[.)]\s+)/, "").replace(/^\[[ xX]\]\s*/, ""))
    .filter(Boolean);
  if (listItems.length) return listItems.slice(0, 8);
  const plain = value
    .replace(/[#>*_`~]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return plain ? [plain.slice(0, 220)] : [];
}

// ---------------------------------------------------------------------------
// Entreprises
// ---------------------------------------------------------------------------
export interface CompanyFilters {
  q?: string;
  sector?: string;
  status?: string;
  conviction?: string;
  sort?: "name" | "updated" | "conviction";
}

/** Les entreprises suivies par l'utilisateur (fiches de recherche), fusionnées. */
export const listCompanies = cachedQuery(
  "listCompanies",
  [TAG.companies],
  async (userId, filters: CompanyFilters = {}): Promise<CompanyView[]> => {
    const research = await prisma.userCompany.findMany({
      where: { userId },
      include: { company: true },
    });
    let companies = research.map((r) => mergeCompanyView(r.company, r));

    if (filters.q) {
      const q = filters.q.toLowerCase();
      companies = companies.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          (c.ticker ?? "").toLowerCase().includes(q) ||
          (c.sector ?? "").toLowerCase().includes(q)
      );
    }
    if (filters.sector) companies = companies.filter((c) => c.sector === filters.sector);
    if (filters.status) companies = companies.filter((c) => c.status === filters.status);
    if (filters.conviction)
      companies = companies.filter((c) => c.conviction === filters.conviction);

    const convictionOrder = { FORTE: 3, MOYENNE: 2, FAIBLE: 1, NON_DEFINIE: 0 };
    return companies.sort((a, b) => {
      if (filters.sort === "name") return a.name.localeCompare(b.name, "fr");
      if (filters.sort === "conviction")
        return convictionOrder[b.conviction] - convictionOrder[a.conviction];
      return b.updatedAt.getTime() - a.updatedAt.getTime();
    });
  }
);

export async function getSectors(): Promise<string[]> {
  const companies = await listCompanies();
  return [...new Set(companies.map((c) => c.sector).filter((s): s is string => !!s))].sort((a, b) =>
    a.localeCompare(b, "fr")
  );
}

/**
 * Fiche complète d'une entreprise visible par l'utilisateur (catalogue commun
 * ou privée à lui), fusionnée avec sa recherche. Les données liées (notes,
 * sources, risques…) sont strictement les siennes.
 */
export const getCompany = cachedQuery(
  "getCompany",
  [
    TAG.companies,
    TAG.notes,
    TAG.sources,
    TAG.risks,
    TAG.graph,
    TAG.portfolio,
    TAG.watchlist,
    TAG.decisions,
  ],
  async (userId, id: string) => {
    const [company, research] = await Promise.all([
      prisma.company.findFirst({
        where: { id, OR: [{ userId: null }, { userId }] },
        include: {
          notes: { where: { userId }, orderBy: { updatedAt: "desc" } },
          sources: { where: { userId }, orderBy: { updatedAt: "desc" } },
          risks: { where: { userId }, orderBy: { updatedAt: "desc" } },
          graphNodes: { where: { userId } },
          positions: { where: { userId }, orderBy: { createdAt: "asc" } },
          watchlistItems: { where: { userId } },
          decisions: {
            where: { userId },
            orderBy: [{ date: "desc" }, { createdAt: "desc" }],
          },
        },
      }),
      prisma.userCompany.findUnique({
        where: { userId_companyId: { userId, companyId: id } },
      }),
    ]);
    if (!company) return null;
    const { notes, sources, risks, graphNodes, positions, watchlistItems, decisions, ...catalog } =
      company;
    return {
      ...mergeCompanyView(catalog, research),
      notes,
      sources,
      risks,
      graphNodes,
      positions,
      watchlistItems,
      decisions,
    };
  }
);

// ---------------------------------------------------------------------------
// Portefeuille & liste de suivi
// ---------------------------------------------------------------------------
export const getPortfolio = cachedQuery("getPortfolio", [TAG.portfolio, TAG.companies], (userId) =>
  prisma.portfolioPosition.findMany({
    where: { userId },
    orderBy: [{ name: "asc" }, { createdAt: "asc" }],
    include: { company: { select: { id: true, name: true, website: true } } },
  })
);

export const getWatchlist = cachedQuery("getWatchlist", [TAG.watchlist, TAG.companies], (userId) =>
  prisma.watchlistItem.findMany({
    where: { userId },
    orderBy: [{ priority: "desc" }, { reviewAt: { sort: "asc", nulls: "last" } }, { name: "asc" }],
    include: { company: { select: { id: true, name: true, website: true } } },
  })
);

// ---------------------------------------------------------------------------
// Relations directes d'un nœud (pour fiches + panneau de graphe)
// ---------------------------------------------------------------------------
export interface RelationView {
  id: string;
  type: string;
  strength: string;
  description: string | null;
  direction: "out" | "in";
  otherLabel: string;
  otherType: string;
  otherNodeId: string;
  otherCompanyId: string | null;
  otherThemeId: string | null;
}

async function relationsForNodeImpl(userId: string, nodeId: string): Promise<RelationView[]> {
  const rels = await prisma.relation.findMany({
    where: { userId, OR: [{ sourceNodeId: nodeId }, { targetNodeId: nodeId }] },
    include: { sourceNode: true, targetNode: true },
    orderBy: { createdAt: "asc" },
  });
  return rels.map((r) => {
    const isOut = r.sourceNodeId === nodeId;
    const other = isOut ? r.targetNode : r.sourceNode;
    return {
      id: r.id,
      type: r.type,
      strength: r.strength,
      description: r.description,
      direction: isOut ? "out" : "in",
      otherLabel: other.label,
      otherType: other.type,
      otherNodeId: other.id,
      otherCompanyId: other.companyId,
      otherThemeId: other.themeId,
    };
  });
}

export const getRelationsForNode = cachedQuery(
  "getRelationsForNode",
  [TAG.graph],
  relationsForNodeImpl
);

export const getRelationsForCompany = cachedQuery(
  "getRelationsForCompany",
  [TAG.graph],
  async (userId, companyId: string): Promise<RelationView[]> => {
    const node = await prisma.graphNode.findFirst({ where: { companyId, userId } });
    if (!node) return [];
    return relationsForNodeImpl(userId, node.id);
  }
);

export const getRelationsForTheme = cachedQuery(
  "getRelationsForTheme",
  [TAG.graph],
  async (userId, themeId: string): Promise<RelationView[]> => {
    const node = await prisma.graphNode.findFirst({ where: { themeId, userId } });
    if (!node) return [];
    return relationsForNodeImpl(userId, node.id);
  }
);

// ---------------------------------------------------------------------------
// Thèmes
// ---------------------------------------------------------------------------
export const listThemes = cachedQuery(
  "listThemes",
  [TAG.themes, TAG.notes],
  async (userId, q?: string) => {
    const where: Prisma.ThemeWhereInput = { userId };
    if (q) {
      where.OR = [
        { name: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
      ];
    }
    return prisma.theme.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      include: { _count: { select: { notes: true } } },
    });
  }
);

export const getTheme = cachedQuery(
  "getTheme",
  [TAG.themes, TAG.notes, TAG.sources, TAG.graph],
  (userId, id: string) =>
    prisma.theme.findFirst({
      where: { id, userId },
      include: {
        notes: { orderBy: { updatedAt: "desc" } },
        sources: { orderBy: { updatedAt: "desc" } },
        graphNodes: true,
      },
    })
);

// ---------------------------------------------------------------------------
// Notes
// ---------------------------------------------------------------------------
export interface NoteFilters {
  q?: string;
  type?: string;
  companyId?: string;
  themeId?: string;
  tag?: string;
  /** Id d'un dossier, ou "root" pour les notes hors dossier. */
  folderId?: string;
}

// La liste ne charge pas `content` : inutile pour l'affichage et coûteux à
// transférer depuis Neon quand les notes s'allongent.
export const listNotes = cachedQuery(
  "listNotes",
  [TAG.notes, TAG.folders, TAG.companies, TAG.themes, TAG.tags],
  async (userId, filters: NoteFilters = {}) => {
    const where: Prisma.NoteWhereInput = { userId };
    const and: Prisma.NoteWhereInput[] = [];
    if (filters.q) {
      and.push({
        OR: [
          { title: { contains: filters.q, mode: "insensitive" } },
          { content: { contains: filters.q, mode: "insensitive" } },
        ],
      });
    }
    if (filters.type) and.push({ type: filters.type as Prisma.NoteWhereInput["type"] });
    if (filters.companyId) and.push({ companyId: filters.companyId });
    if (filters.themeId) and.push({ themeId: filters.themeId });
    if (filters.tag) and.push({ tags: { some: { name: filters.tag } } });
    if (filters.folderId === "root") and.push({ folderId: null });
    else if (filters.folderId) and.push({ folderId: filters.folderId });
    if (and.length) where.AND = and;

    return prisma.note.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        title: true,
        type: true,
        folderId: true,
        createdAt: true,
        updatedAt: true,
        company: { select: { id: true, name: true } },
        theme: { select: { id: true, name: true } },
        tags: { select: { id: true, name: true } },
      },
    });
  }
);

export type NoteListItem = Awaited<ReturnType<typeof listNotes>>[number];

export const getNote = cachedQuery(
  "getNote",
  [TAG.notes, TAG.folders, TAG.companies, TAG.themes, TAG.tags, TAG.sources],
  (userId, id: string) =>
    prisma.note.findFirst({
      where: { id, userId },
      include: { company: true, theme: true, tags: true, sources: true, folder: true },
    })
);

export const getAllTags = cachedQuery("getAllTags", [TAG.tags], (userId) =>
  prisma.tag.findMany({ where: { userId }, orderBy: { name: "asc" } })
);

// ---------------------------------------------------------------------------
// Dossiers de notes
// ---------------------------------------------------------------------------
export interface NoteFolderItem {
  id: string;
  name: string;
  emoji: string | null;
  parentId: string | null;
  position: number;
  noteCount: number;
}

export const listNoteFolders = cachedQuery(
  "listNoteFolders",
  [TAG.folders, TAG.notes],
  async (userId): Promise<NoteFolderItem[]> => {
    const folders = await prisma.noteFolder.findMany({
      where: { userId },
      orderBy: [{ position: "asc" }, { createdAt: "asc" }],
      include: { _count: { select: { notes: true } } },
    });
    return folders.map((folder) => ({
      id: folder.id,
      name: folder.name,
      emoji: folder.emoji,
      parentId: folder.parentId,
      position: folder.position,
      noteCount: folder._count.notes,
    }));
  }
);

// ---------------------------------------------------------------------------
// Stockage (images téléversées)
// ---------------------------------------------------------------------------
export const getStorageUsage = cachedQuery("getStorageUsage", [TAG.storage], async (userId) => {
  const [aggregate, fileCount] = await Promise.all([
    prisma.attachment.aggregate({ where: { userId }, _sum: { size: true } }),
    prisma.attachment.count({ where: { userId } }),
  ]);
  return { usedBytes: aggregate._sum.size ?? 0, fileCount };
});

export const getNoteCounts = cachedQuery("getNoteCounts", [TAG.notes], async (userId) => {
  const [total, unfiled] = await Promise.all([
    prisma.note.count({ where: { userId } }),
    prisma.note.count({ where: { userId, folderId: null } }),
  ]);
  return { total, unfiled };
});

// ---------------------------------------------------------------------------
// Options (formulaires : listes d'entreprises / thèmes / nœuds)
// ---------------------------------------------------------------------------
export const getCompanyOptions = cachedQuery(
  "getCompanyOptions",
  [TAG.companies],
  async (userId) => {
    const research = await prisma.userCompany.findMany({
      where: { userId },
      include: { company: { select: { id: true, name: true } } },
    });
    return research
      .map((r) => ({ value: r.company.id, label: r.customName ?? r.company.name }))
      .sort((a, b) => a.label.localeCompare(b.label, "fr"));
  }
);

/** Options d'entreprises avec ticker (pour lier automatiquement une position). */
export const getCompanyOptionsWithTicker = cachedQuery(
  "getCompanyOptionsWithTicker",
  [TAG.companies],
  async (userId) => {
    const research = await prisma.userCompany.findMany({
      where: { userId },
      include: { company: { select: { id: true, name: true, ticker: true } } },
    });
    return research
      .map((r) => ({
        value: r.company.id,
        label: r.customName ?? r.company.name,
        ticker: r.company.ticker,
      }))
      .sort((a, b) => a.label.localeCompare(b.label, "fr"));
  }
);

export const getThemeOptions = cachedQuery("getThemeOptions", [TAG.themes], async (userId) => {
  const rows = await prisma.theme.findMany({
    where: { userId },
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });
  return rows.map((r) => ({ value: r.id, label: r.name }));
});

export const getNodeOptions = cachedQuery("getNodeOptions", [TAG.graph], (userId) =>
  prisma.graphNode.findMany({
    where: { userId },
    orderBy: { label: "asc" },
    select: { id: true, label: true, type: true },
  })
);

// ---------------------------------------------------------------------------
// Graphe
// ---------------------------------------------------------------------------
export const getResearchGraphs = cachedQuery("getResearchGraphs", [TAG.graph], (userId) =>
  prisma.researchGraph.findMany({
    where: { userId },
    orderBy: [{ isDefault: "desc" }, { updatedAt: "desc" }],
    include: { _count: { select: { nodes: true } } },
  })
);

export const getGraphCatalogNodes = cachedQuery("getGraphCatalogNodes", [TAG.graph], (userId) =>
  prisma.graphNode.findMany({
    where: { userId },
    orderBy: { label: "asc" },
    select: { id: true, label: true, type: true },
  })
);

export const getGraphData = cachedQuery(
  "getGraphData",
  [TAG.graph, TAG.companies],
  async (userId, graphId?: string) => {
    const graph =
      (graphId ? await prisma.researchGraph.findFirst({ where: { id: graphId, userId } }) : null) ??
      (await prisma.researchGraph.findFirst({
        where: { userId },
        orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
      }));

    if (!graph) return { graph: null, nodes: [], relations: [] };

    const memberships = await prisma.researchGraphNode.findMany({
      where: { graphId: graph.id },
      include: {
        node: {
          include: {
            company: { select: { country: true, peaEligible: true } },
          },
        },
      },
    });
    const nodeIds = memberships.map((membership) => membership.nodeId);
    const relations = nodeIds.length
      ? await prisma.relation.findMany({
          where: {
            userId,
            sourceNodeId: { in: nodeIds },
            targetNodeId: { in: nodeIds },
          },
        })
      : [];
    const nodes = memberships.map((membership) => ({
      ...membership.node,
      positionX: membership.positionX,
      positionY: membership.positionY,
    }));
    return { graph, nodes, relations };
  }
);

// ---------------------------------------------------------------------------
// Recherche globale
// ---------------------------------------------------------------------------
export interface SearchResult {
  id: string;
  kind: "company" | "theme" | "note" | "source" | "risk" | "graph";
  title: string;
  subtitle?: string;
  href: string;
  score: number;
}

export async function globalSearch(q: string): Promise<SearchResult[]> {
  const query = q.trim();
  if (query.length < 1) return [];
  const userId = await getCurrentUserId();

  const [companyResearch, themes, notes, sources, risks, graphNodes, graphs] = await Promise.all([
    prisma.userCompany.findMany({
      where: {
        userId,
        OR: [
          { customName: { contains: query, mode: "insensitive" } },
          { customDescription: { contains: query, mode: "insensitive" } },
          { customSector: { contains: query, mode: "insensitive" } },
          { company: { name: { contains: query, mode: "insensitive" } } },
          { company: { ticker: { contains: query, mode: "insensitive" } } },
          { company: { sector: { contains: query, mode: "insensitive" } } },
          { company: { description: { contains: query, mode: "insensitive" } } },
          { businessOverview: { contains: query, mode: "insensitive" } },
          { productsAndServices: { contains: query, mode: "insensitive" } },
          { mainCustomers: { contains: query, mode: "insensitive" } },
          { mainSuppliers: { contains: query, mode: "insensitive" } },
          { competitors: { contains: query, mode: "insensitive" } },
          { competitiveAdvantage: { contains: query, mode: "insensitive" } },
          { reasonsToFollow: { contains: query, mode: "insensitive" } },
          { openQuestions: { contains: query, mode: "insensitive" } },
          { investmentThesis: { contains: query, mode: "insensitive" } },
        ],
      },
      include: { company: true },
      take: 10,
    }),
    prisma.theme.findMany({
      where: {
        userId,
        OR: [
          { name: { contains: query, mode: "insensitive" } },
          { description: { contains: query, mode: "insensitive" } },
          { mainHypothesis: { contains: query, mode: "insensitive" } },
          { whyItMatters: { contains: query, mode: "insensitive" } },
          { beneficiaries: { contains: query, mode: "insensitive" } },
          { losers: { contains: query, mode: "insensitive" } },
          { bottlenecks: { contains: query, mode: "insensitive" } },
          { bullArguments: { contains: query, mode: "insensitive" } },
          { bearArguments: { contains: query, mode: "insensitive" } },
          { openQuestions: { contains: query, mode: "insensitive" } },
        ],
      },
      take: 8,
    }),
    prisma.note.findMany({
      where: {
        userId,
        OR: [
          { title: { contains: query, mode: "insensitive" } },
          { content: { contains: query, mode: "insensitive" } },
          { tags: { some: { name: { contains: query, mode: "insensitive" } } } },
        ],
      },
      take: 8,
      include: { company: true, theme: true, tags: true },
    }),
    prisma.source.findMany({
      where: {
        userId,
        OR: [
          { title: { contains: query, mode: "insensitive" } },
          { author: { contains: query, mode: "insensitive" } },
          { comment: { contains: query, mode: "insensitive" } },
        ],
      },
      take: 8,
      include: {
        company: { select: { id: true, name: true } },
        theme: { select: { id: true, name: true } },
        note: { select: { id: true, title: true } },
      },
    }),
    prisma.risk.findMany({
      where: {
        userId,
        OR: [
          { title: { contains: query, mode: "insensitive" } },
          { description: { contains: query, mode: "insensitive" } },
          { watchIndicators: { contains: query, mode: "insensitive" } },
        ],
      },
      take: 6,
      include: { company: { select: { id: true, name: true } } },
    }),
    prisma.graphNode.findMany({
      where: {
        userId,
        OR: [
          { label: { contains: query, mode: "insensitive" } },
          { description: { contains: query, mode: "insensitive" } },
        ],
      },
      take: 8,
      orderBy: { updatedAt: "desc" },
    }),
    prisma.researchGraph.findMany({
      where: { userId, name: { contains: query, mode: "insensitive" } },
      take: 5,
      orderBy: { updatedAt: "desc" },
    }),
  ]);

  const companies = companyResearch.map((r) => mergeCompanyView(r.company, r));
  const candidates: Array<
    SearchResult & { searchFields: Array<string | null | undefined>; updatedAt: Date }
  > = [
    ...companies.map((company, index) => {
      const research = companyResearch[index];
      const searchFields = [
        company.ticker,
        company.sector,
        company.description,
        company.businessOverview,
        company.productsAndServices,
        company.mainCustomers,
        company.mainSuppliers,
        company.competitors,
        company.competitiveAdvantage,
        company.reasonsToFollow,
        company.openQuestions,
        company.investmentThesis,
      ];
      return {
        id: company.id,
        kind: "company" as const,
        title: company.name,
        subtitle: excerptFor(query, searchFields) ?? company.ticker ?? company.sector ?? undefined,
        href: includesQuery(company.investmentThesis, query)
          ? `/companies/${company.id}?tab=these`
          : `/companies/${company.id}`,
        score: 0,
        searchFields,
        updatedAt: research.updatedAt,
      };
    }),
    ...themes.map((theme) => {
      const searchFields = [
        theme.description,
        theme.mainHypothesis,
        theme.whyItMatters,
        theme.beneficiaries,
        theme.losers,
        theme.bottlenecks,
        theme.bullArguments,
        theme.bearArguments,
        theme.openQuestions,
      ];
      return {
        id: theme.id,
        kind: "theme" as const,
        title: theme.name,
        subtitle: excerptFor(query, searchFields),
        href: `/themes/${theme.id}`,
        score: 0,
        searchFields,
        updatedAt: theme.updatedAt,
      };
    }),
    ...notes.map((note) => {
      const searchFields = [note.content, ...note.tags.map((tag) => `#${tag.name}`)];
      return {
        id: note.id,
        kind: "note" as const,
        title: note.title,
        subtitle:
          excerptFor(query, searchFields) ?? note.company?.name ?? note.theme?.name ?? undefined,
        href: `/notes/${note.id}`,
        score: 0,
        searchFields,
        updatedAt: note.updatedAt,
      };
    }),
    ...sources.map((source) => {
      const searchFields = [source.author, source.comment];
      return {
        id: source.id,
        kind: "source" as const,
        title: source.title,
        subtitle:
          excerptFor(query, searchFields) ??
          source.company?.name ??
          source.theme?.name ??
          source.note?.title ??
          undefined,
        href: `/sources?source=${encodeURIComponent(source.id)}`,
        score: 0,
        searchFields,
        updatedAt: source.updatedAt,
      };
    }),
    ...risks.map((risk) => {
      const searchFields = [risk.description, risk.watchIndicators, risk.company.name];
      return {
        id: risk.id,
        kind: "risk" as const,
        title: risk.title,
        subtitle: excerptFor(query, searchFields) ?? risk.company.name,
        href: `/companies/${risk.company.id}?tab=risques`,
        score: 0,
        searchFields,
        updatedAt: risk.updatedAt,
      };
    }),
    ...graphNodes.map((node) => {
      const searchFields = [node.description, node.type];
      return {
        id: node.id,
        kind: "graph" as const,
        title: node.label,
        subtitle: excerptFor(query, searchFields) ?? node.type.toLocaleLowerCase("fr"),
        href: `/graph?focus=${encodeURIComponent(node.id)}`,
        score: 0,
        searchFields,
        updatedAt: node.updatedAt,
      };
    }),
    ...graphs.map((graph) => ({
      id: graph.id,
      kind: "graph" as const,
      title: graph.name,
      subtitle: "Graphe de recherche",
      href: `/graph?graph=${encodeURIComponent(graph.id)}`,
      score: 0,
      searchFields: ["graphe de recherche"],
      updatedAt: graph.updatedAt,
    })),
  ];

  return candidates
    .map(({ searchFields, ...candidate }) => ({
      ...candidate,
      score: searchScore(candidate.title, searchFields, query),
    }))
    .sort((a, b) => b.score - a.score || b.updatedAt.getTime() - a.updatedAt.getTime())
    .slice(0, 30)
    .map(({ updatedAt, ...result }) => {
      void updatedAt;
      return result;
    });
}

function normalizeSearchText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("fr")
    .trim();
}

function includesQuery(value: string | null | undefined, query: string): boolean {
  if (!value) return false;
  return normalizeSearchText(value).includes(normalizeSearchText(query));
}

function searchScore(
  title: string,
  fields: Array<string | null | undefined>,
  query: string
): number {
  const needle = normalizeSearchText(query);
  const normalizedTitle = normalizeSearchText(title);
  if (normalizedTitle === needle) return 120;
  if (normalizedTitle.startsWith(needle)) return 100;
  if (normalizedTitle.includes(needle)) return 82;

  let best = 0;
  for (const field of fields) {
    if (!field) continue;
    const normalized = normalizeSearchText(field);
    if (normalized === needle) best = Math.max(best, 72);
    else if (normalized.startsWith(needle)) best = Math.max(best, 62);
    else if (normalized.includes(needle)) best = Math.max(best, 48);
  }
  return best;
}

function excerptFor(
  query: string,
  fields: Array<string | null | undefined>,
  radius = 72
): string | undefined {
  const needle = normalizeSearchText(query);
  for (const field of fields) {
    if (!field) continue;
    const clean = field
      .replace(/```[\s\S]*?```/g, " ")
      .replace(/[#>*_`~\[\]]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    const normalized = normalizeSearchText(clean);
    const index = normalized.indexOf(needle);
    if (index < 0) continue;
    const start = Math.max(0, index - radius);
    const end = Math.min(clean.length, index + query.length + radius);
    return `${start > 0 ? "…" : ""}${clean.slice(start, end).trim()}${end < clean.length ? "…" : ""}`;
  }
  return undefined;
}

// ---------------------------------------------------------------------------
// Export complet
// ---------------------------------------------------------------------------
export async function exportAllData() {
  const userId = await getCurrentUserId();
  const [
    companyResearch,
    themes,
    notes,
    noteFolders,
    attachments,
    tags,
    sources,
    risks,
    graphNodes,
    researchGraphs,
    researchGraphNodes,
    graphPublications,
    relations,
    portfolioPositions,
    watchlistItems,
    decisions,
  ] = await Promise.all([
    prisma.userCompany.findMany({ where: { userId }, include: { company: true } }),
    prisma.theme.findMany({ where: { userId } }),
    prisma.note.findMany({ where: { userId }, include: { tags: true } }),
    prisma.noteFolder.findMany({ where: { userId } }),
    prisma.attachment.findMany({
      where: { userId },
      select: {
        id: true,
        key: true,
        filename: true,
        mimeType: true,
        size: true,
        noteId: true,
        companyId: true,
        themeId: true,
        userId: true,
        createdAt: true,
      },
    }),
    prisma.tag.findMany({ where: { userId } }),
    prisma.source.findMany({ where: { userId } }),
    prisma.risk.findMany({ where: { userId } }),
    prisma.graphNode.findMany({ where: { userId } }),
    prisma.researchGraph.findMany({ where: { userId } }),
    prisma.researchGraphNode.findMany({ where: { graph: { userId } } }),
    prisma.graphPublication.findMany({ where: { userId } }),
    prisma.relation.findMany({ where: { userId } }),
    prisma.portfolioPosition.findMany({ where: { userId } }),
    prisma.watchlistItem.findMany({ where: { userId } }),
    prisma.decisionEntry.findMany({
      where: { userId },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    }),
  ]);
  // Vue fusionnée (catalogue + recherche personnelle) : lisible et restaurable.
  const companies = companyResearch.map((r) => mergeCompanyView(r.company, r));
  return {
    exportedAt: new Date().toISOString(),
    app: "gootm",
    version: 5,
    data: {
      companies,
      themes,
      notes,
      noteFolders,
      attachments,
      tags,
      sources,
      risks,
      graphNodes,
      researchGraphs,
      researchGraphNodes,
      graphPublications,
      relations,
      portfolioPositions,
      watchlistItems,
      decisions,
    },
  };
}
