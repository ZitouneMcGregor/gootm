import { prisma } from "./prisma";
import type { Prisma } from "@prisma/client";

// ---------------------------------------------------------------------------
// Vue d'ensemble
// ---------------------------------------------------------------------------
export async function getOverview() {
  const [recentCompanies, recentThemes, recentNotes, activeThemes, followedCompanies] =
    await Promise.all([
      prisma.company.findMany({ orderBy: { updatedAt: "desc" }, take: 5 }),
      prisma.theme.findMany({ orderBy: { updatedAt: "desc" }, take: 5 }),
      prisma.note.findMany({
        orderBy: { updatedAt: "desc" },
        take: 5,
        include: { company: true, theme: true },
      }),
      prisma.theme.findMany({
        where: { status: { in: ["ACTIF", "EN_RECHERCHE"] } },
        orderBy: { updatedAt: "desc" },
        take: 6,
        include: {
          _count: { select: { notes: true } },
          graphNodes: { select: { id: true } },
        },
      }),
      prisma.company.findMany({
        where: {
          status: { in: ["EN_RECHERCHE", "A_SURVEILLER", "THESE_COMPLETE", "EN_PORTEFEUILLE"] },
        },
        orderBy: { updatedAt: "desc" },
        take: 8,
      }),
    ]);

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

  return { recent, activeThemes: themesWithCompanyCounts, followedCompanies, recentNotes };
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

export async function listCompanies(filters: CompanyFilters = {}) {
  const where: Prisma.CompanyWhereInput = {};
  if (filters.q) {
    where.OR = [
      { name: { contains: filters.q, mode: "insensitive" } },
      { ticker: { contains: filters.q, mode: "insensitive" } },
      { sector: { contains: filters.q, mode: "insensitive" } },
    ];
  }
  if (filters.sector) where.sector = filters.sector;
  if (filters.status) where.status = filters.status as Prisma.CompanyWhereInput["status"];
  if (filters.conviction)
    where.conviction = filters.conviction as Prisma.CompanyWhereInput["conviction"];

  const convictionOrder = { FORTE: 3, MOYENNE: 2, FAIBLE: 1, NON_DEFINIE: 0 };
  const companies = await prisma.company.findMany({ where });

  const sorted = [...companies].sort((a, b) => {
    if (filters.sort === "name") return a.name.localeCompare(b.name, "fr");
    if (filters.sort === "conviction")
      return convictionOrder[b.conviction] - convictionOrder[a.conviction];
    return b.updatedAt.getTime() - a.updatedAt.getTime();
  });
  return sorted;
}

export async function getSectors(): Promise<string[]> {
  const rows = await prisma.company.findMany({
    where: { sector: { not: null } },
    select: { sector: true },
    distinct: ["sector"],
  });
  return rows
    .map((r) => r.sector)
    .filter((s): s is string => !!s)
    .sort((a, b) => a.localeCompare(b, "fr"));
}

export async function getCompany(id: string) {
  return prisma.company.findUnique({
    where: { id },
    include: {
      notes: { orderBy: { updatedAt: "desc" } },
      sources: { orderBy: { updatedAt: "desc" } },
      risks: { orderBy: { updatedAt: "desc" } },
      graphNodes: true,
      positions: { orderBy: { createdAt: "asc" } },
      watchlistItems: true,
    },
  });
}

// ---------------------------------------------------------------------------
// Portefeuille & liste de suivi
// ---------------------------------------------------------------------------
export async function getPortfolio() {
  return prisma.portfolioPosition.findMany({
    orderBy: [{ name: "asc" }, { createdAt: "asc" }],
    include: { company: { select: { id: true, name: true } } },
  });
}

export async function getWatchlist() {
  return prisma.watchlistItem.findMany({
    orderBy: { name: "asc" },
    include: { company: { select: { id: true, name: true } } },
  });
}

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

export async function getRelationsForNode(nodeId: string): Promise<RelationView[]> {
  const rels = await prisma.relation.findMany({
    where: { OR: [{ sourceNodeId: nodeId }, { targetNodeId: nodeId }] },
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

export async function getRelationsForCompany(companyId: string): Promise<RelationView[]> {
  const node = await prisma.graphNode.findFirst({ where: { companyId } });
  if (!node) return [];
  return getRelationsForNode(node.id);
}

export async function getRelationsForTheme(themeId: string): Promise<RelationView[]> {
  const node = await prisma.graphNode.findFirst({ where: { themeId } });
  if (!node) return [];
  return getRelationsForNode(node.id);
}

// ---------------------------------------------------------------------------
// Thèmes
// ---------------------------------------------------------------------------
export async function listThemes(q?: string) {
  const where: Prisma.ThemeWhereInput = {};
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

export async function getTheme(id: string) {
  return prisma.theme.findUnique({
    where: { id },
    include: {
      notes: { orderBy: { updatedAt: "desc" } },
      sources: { orderBy: { updatedAt: "desc" } },
      graphNodes: true,
    },
  });
}

// ---------------------------------------------------------------------------
// Notes
// ---------------------------------------------------------------------------
export interface NoteFilters {
  q?: string;
  type?: string;
  companyId?: string;
  themeId?: string;
  tag?: string;
}

export async function listNotes(filters: NoteFilters = {}) {
  const where: Prisma.NoteWhereInput = {};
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
  if (and.length) where.AND = and;

  return prisma.note.findMany({
    where,
    orderBy: { updatedAt: "desc" },
    include: { company: true, theme: true, tags: true },
  });
}

export async function getNote(id: string) {
  return prisma.note.findUnique({
    where: { id },
    include: { company: true, theme: true, tags: true, sources: true },
  });
}

export async function getAllTags() {
  return prisma.tag.findMany({ orderBy: { name: "asc" } });
}

// ---------------------------------------------------------------------------
// Options (formulaires : listes d'entreprises / thèmes / nœuds)
// ---------------------------------------------------------------------------
export async function getCompanyOptions() {
  const rows = await prisma.company.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });
  return rows.map((r) => ({ value: r.id, label: r.name }));
}

/** Options d'entreprises avec ticker (pour lier automatiquement une position). */
export async function getCompanyOptionsWithTicker() {
  const rows = await prisma.company.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true, ticker: true },
  });
  return rows.map((r) => ({ value: r.id, label: r.name, ticker: r.ticker }));
}

export async function getThemeOptions() {
  const rows = await prisma.theme.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });
  return rows.map((r) => ({ value: r.id, label: r.name }));
}

export async function getNodeOptions() {
  const rows = await prisma.graphNode.findMany({
    orderBy: { label: "asc" },
    select: { id: true, label: true, type: true },
  });
  return rows;
}

// ---------------------------------------------------------------------------
// Graphe
// ---------------------------------------------------------------------------
export async function getResearchGraphs() {
  return prisma.researchGraph.findMany({
    orderBy: [{ isDefault: "desc" }, { updatedAt: "desc" }],
    include: { _count: { select: { nodes: true } } },
  });
}

export async function getGraphCatalogNodes() {
  return prisma.graphNode.findMany({
    orderBy: { label: "asc" },
    select: { id: true, label: true, type: true },
  });
}

export async function getGraphData(graphId?: string) {
  const graph =
    (graphId ? await prisma.researchGraph.findUnique({ where: { id: graphId } }) : null) ??
    (await prisma.researchGraph.findFirst({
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

// ---------------------------------------------------------------------------
// Recherche globale
// ---------------------------------------------------------------------------
export interface SearchResult {
  id: string;
  kind: "company" | "theme" | "note";
  title: string;
  subtitle?: string;
  href: string;
}

export async function globalSearch(q: string): Promise<SearchResult[]> {
  const query = q.trim();
  if (query.length < 1) return [];

  const [companies, themes, notes] = await Promise.all([
    prisma.company.findMany({
      where: {
        OR: [
          { name: { contains: query, mode: "insensitive" } },
          { ticker: { contains: query, mode: "insensitive" } },
        ],
      },
      take: 6,
    }),
    prisma.theme.findMany({
      where: {
        OR: [
          { name: { contains: query, mode: "insensitive" } },
          { description: { contains: query, mode: "insensitive" } },
        ],
      },
      take: 6,
    }),
    prisma.note.findMany({
      where: {
        OR: [
          { title: { contains: query, mode: "insensitive" } },
          { content: { contains: query, mode: "insensitive" } },
        ],
      },
      take: 8,
      include: { company: true, theme: true },
    }),
  ]);

  return [
    ...companies.map((c) => ({
      id: c.id,
      kind: "company" as const,
      title: c.name,
      subtitle: c.ticker ?? c.sector ?? undefined,
      href: `/companies/${c.id}`,
    })),
    ...themes.map((t) => ({
      id: t.id,
      kind: "theme" as const,
      title: t.name,
      subtitle: t.description ?? undefined,
      href: `/themes/${t.id}`,
    })),
    ...notes.map((n) => ({
      id: n.id,
      kind: "note" as const,
      title: n.title,
      subtitle: n.company?.name ?? n.theme?.name ?? undefined,
      href: `/notes/${n.id}`,
    })),
  ];
}

// ---------------------------------------------------------------------------
// Export complet
// ---------------------------------------------------------------------------
export async function exportAllData() {
  const [
    companies,
    themes,
    notes,
    tags,
    sources,
    risks,
    graphNodes,
    researchGraphs,
    researchGraphNodes,
    relations,
    portfolioPositions,
    watchlistItems,
  ] = await Promise.all([
    prisma.company.findMany(),
    prisma.theme.findMany(),
    prisma.note.findMany({ include: { tags: true } }),
    prisma.tag.findMany(),
    prisma.source.findMany(),
    prisma.risk.findMany(),
    prisma.graphNode.findMany(),
    prisma.researchGraph.findMany(),
    prisma.researchGraphNode.findMany(),
    prisma.relation.findMany(),
    prisma.portfolioPosition.findMany(),
    prisma.watchlistItem.findMany(),
  ]);
  return {
    exportedAt: new Date().toISOString(),
    app: "gootm",
    version: 3,
    data: {
      companies,
      themes,
      notes,
      tags,
      sources,
      risks,
      graphNodes,
      researchGraphs,
      researchGraphNodes,
      relations,
      portfolioPositions,
      watchlistItems,
    },
  };
}
