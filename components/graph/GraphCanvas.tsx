"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  useReactFlow,
  MarkerType,
  type Node,
  type Edge,
  type Connection,
  type NodeMouseHandler,
} from "@xyflow/react";
import { GraphNodeCard } from "./GraphNodeCard";
import { GraphFilters } from "./GraphFilters";
import { GraphDetailsPanel, type PanelRelation } from "./GraphDetailsPanel";
import { RelationForm, type NodeOption } from "./RelationForm";
import { NodeForm } from "./NodeForm";
import { NODE_KINDS, NODE_KIND_META, REL_FAMILIES, relFamilyOf, GRAPH_VIEWS } from "./graph-meta";
import { RELATION_TYPE_LABELS } from "@/lib/labels";
import { Dialog } from "@/components/ui/Dialog";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { EmptyState } from "@/components/shared/EmptyState";
import { useToast } from "@/components/ui/Toast";
import { saveNodePositions, deleteNode, deleteRelation } from "@/app/actions/graph";
import { quickCreateNote } from "@/app/actions/note";
import { Network, Share2 } from "lucide-react";

interface DbNode {
  id: string;
  label: string;
  type: string;
  description: string | null;
  positionX: number;
  positionY: number;
  companyId: string | null;
  themeId: string | null;
  country: string | null;
  peaEligible: boolean | null;
}
interface DbRelation {
  id: string;
  type: string;
  strength: string;
  description: string | null;
  sourceNodeId: string;
  targetNodeId: string;
}

function buildNodes(dbNodes: DbNode[]): Node[] {
  return dbNodes.map((n) => ({
    id: n.id,
    type: "entity",
    position: { x: n.positionX, y: n.positionY },
    data: {
      label: n.label,
      kind: n.type,
      description: n.description,
      companyId: n.companyId,
      themeId: n.themeId,
      country: n.country,
      peaEligible: n.peaEligible,
    },
  }));
}

function buildEdges(rels: DbRelation[]): Edge[] {
  return rels.map((r) => {
    const family = relFamilyOf(r.type);
    return {
      id: r.id,
      source: r.sourceNodeId,
      target: r.targetNodeId,
      data: { type: r.type, strength: r.strength, description: r.description },
      type: "smoothstep",
      markerEnd: { type: MarkerType.ArrowClosed, width: 12, height: 12, color: family.color },
      style: {
        stroke: family.color,
        strokeWidth: 1.35,
        strokeDasharray: r.strength === "INDIRECTE" ? "5 4" : undefined,
      },
      labelShowBg: false,
    };
  });
}

const CARD_WIDTH = 198;
const CARD_HEIGHT = 58;

/** Organise chaque composante autour de son nœud le plus connecté. */
function buildConcentricLayout(dbNodes: DbNode[], relations: DbRelation[]) {
  const adjacency = new Map<string, Set<string>>();
  for (const node of dbNodes) adjacency.set(node.id, new Set());
  for (const relation of relations) {
    adjacency.get(relation.sourceNodeId)?.add(relation.targetNodeId);
    adjacency.get(relation.targetNodeId)?.add(relation.sourceNodeId);
  }

  const remaining = new Set(dbNodes.map((node) => node.id));
  const byId = new Map(dbNodes.map((node) => [node.id, node]));
  const components: string[][] = [];
  while (remaining.size) {
    const first = remaining.values().next().value as string;
    const queue = [first];
    const component: string[] = [];
    remaining.delete(first);
    while (queue.length) {
      const current = queue.shift()!;
      component.push(current);
      for (const neighbor of adjacency.get(current) ?? []) {
        if (remaining.delete(neighbor)) queue.push(neighbor);
      }
    }
    components.push(component);
  }

  components.sort((a, b) => b.length - a.length);
  const positions = new Map<string, { x: number; y: number }>();
  let componentOffsetX = 0;

  for (const component of components) {
    const root = [...component].sort((a, b) => {
      const degreeDiff = (adjacency.get(b)?.size ?? 0) - (adjacency.get(a)?.size ?? 0);
      return degreeDiff || (byId.get(a)?.label ?? "").localeCompare(byId.get(b)?.label ?? "", "fr");
    })[0];
    const levels = new Map<string, number>([[root, 0]]);
    const queue = [root];
    while (queue.length) {
      const current = queue.shift()!;
      for (const neighbor of adjacency.get(current) ?? []) {
        if (!levels.has(neighbor)) {
          levels.set(neighbor, (levels.get(current) ?? 0) + 1);
          queue.push(neighbor);
        }
      }
    }

    positions.set(root, { x: componentOffsetX - CARD_WIDTH / 2, y: -CARD_HEIGHT / 2 });
    const byLevel = new Map<number, string[]>();
    for (const id of component) {
      if (id === root) continue;
      const level = levels.get(id) ?? 1;
      const items = byLevel.get(level) ?? [];
      items.push(id);
      byLevel.set(level, items);
    }

    let outerRadius = 0;
    for (const [level, ids] of [...byLevel.entries()].sort(([a], [b]) => a - b)) {
      ids.sort((a, b) => {
        const degreeDiff = (adjacency.get(b)?.size ?? 0) - (adjacency.get(a)?.size ?? 0);
        return (
          degreeDiff || (byId.get(a)?.label ?? "").localeCompare(byId.get(b)?.label ?? "", "fr")
        );
      });
      const ringSize = 12;
      for (let ring = 0; ring < Math.ceil(ids.length / ringSize); ring++) {
        const ringIds = ids.slice(ring * ringSize, (ring + 1) * ringSize);
        const radius = Math.max(270 + (level - 1) * 235 + ring * 225, ringIds.length * 42);
        outerRadius = Math.max(outerRadius, radius);
        ringIds.forEach((id, index) => {
          const angle = -Math.PI / 2 + (index / ringIds.length) * Math.PI * 2;
          positions.set(id, {
            x: componentOffsetX + Math.cos(angle) * radius - CARD_WIDTH / 2,
            y: Math.sin(angle) * radius - CARD_HEIGHT / 2,
          });
        });
      }
    }
    componentOffsetX += Math.max(900, outerRadius * 2 + 460);
  }

  return dbNodes.map((node) => ({
    id: node.id,
    position: positions.get(node.id) ?? { x: 0, y: 0 },
  }));
}

interface SeedPosition {
  id: string;
  position: { x: number; y: number };
}

/**
 * Sépare les nœuds qui se chevauchent (relaxation par collisions de boîtes).
 * Ne déplace que le strict nécessaire : les dispositions manuelles sont préservées.
 */
function relaxCollisions(seed: SeedPosition[]): SeedPosition[] {
  const MW = CARD_WIDTH + 56;
  const MH = CARD_HEIGHT + 46;
  const pts = seed.map((s) => ({ id: s.id, x: s.position.x, y: s.position.y }));
  for (let it = 0; it < 160; it++) {
    let moved = false;
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        const a = pts[i];
        const b = pts[j];
        let dx = b.x - a.x;
        const dy = b.y - a.y;
        if (dx === 0 && dy === 0) dx = 1; // superposition exacte : on désaxe
        const ox = MW - Math.abs(dx);
        const oy = MH - Math.abs(dy);
        if (ox > 0 && oy > 0) {
          moved = true;
          if (ox < oy) {
            const push = ((dx >= 0 ? 1 : -1) * ox) / 2;
            a.x -= push;
            b.x += push;
          } else {
            const push = ((dy >= 0 ? 1 : -1) * oy) / 2;
            a.y -= push;
            b.y += push;
          }
        }
      }
    }
    if (!moved) break;
  }
  return pts.map((p) => ({ id: p.id, position: { x: p.x, y: p.y } }));
}

interface LayoutScore {
  crossings: number;
  edgeLength: number;
}

function segmentsCross(
  a: { x: number; y: number },
  b: { x: number; y: number },
  c: { x: number; y: number },
  d: { x: number; y: number }
) {
  const orientation = (
    p: { x: number; y: number },
    q: { x: number; y: number },
    r: { x: number; y: number }
  ) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
  const o1 = orientation(a, b, c);
  const o2 = orientation(a, b, d);
  const o3 = orientation(c, d, a);
  const o4 = orientation(c, d, b);
  return o1 * o2 < 0 && o3 * o4 < 0;
}

function scoreLayout(layout: SeedPosition[], relations: DbRelation[]): LayoutScore {
  const points = new Map(
    layout.map(({ id, position }) => [
      id,
      { x: position.x + CARD_WIDTH / 2, y: position.y + CARD_HEIGHT / 2 },
    ])
  );
  let crossings = 0;
  let edgeLength = 0;

  for (const relation of relations) {
    const source = points.get(relation.sourceNodeId);
    const target = points.get(relation.targetNodeId);
    if (!source || !target) continue;
    const dx = target.x - source.x;
    const dy = target.y - source.y;
    edgeLength += dx * dx + dy * dy;
  }

  for (let i = 0; i < relations.length; i++) {
    const first = relations[i];
    const a = points.get(first.sourceNodeId);
    const b = points.get(first.targetNodeId);
    if (!a || !b) continue;
    for (let j = i + 1; j < relations.length; j++) {
      const second = relations[j];
      if (
        first.sourceNodeId === second.sourceNodeId ||
        first.sourceNodeId === second.targetNodeId ||
        first.targetNodeId === second.sourceNodeId ||
        first.targetNodeId === second.targetNodeId
      ) {
        continue;
      }
      const c = points.get(second.sourceNodeId);
      const d = points.get(second.targetNodeId);
      if (c && d && segmentsCross(a, b, c, d)) crossings++;
    }
  }

  return { crossings, edgeLength };
}

/**
 * Échange les places des nœuds au sein de chaque composante jusqu'à ce qu'aucun
 * échange ne réduise davantage les croisements. À égalité, les liens courts gagnent.
 */
function minimizeEdgeCrossings(
  seed: SeedPosition[],
  relations: DbRelation[],
  dbNodes: DbNode[]
): { layout: SeedPosition[]; before: number; after: number } {
  const layout = seed.map(({ id, position }) => ({ id, position: { ...position } }));
  const adjacency = new Map(dbNodes.map((node) => [node.id, new Set<string>()]));
  for (const relation of relations) {
    adjacency.get(relation.sourceNodeId)?.add(relation.targetNodeId);
    adjacency.get(relation.targetNodeId)?.add(relation.sourceNodeId);
  }

  const remaining = new Set(dbNodes.map((node) => node.id));
  const components: string[][] = [];
  while (remaining.size) {
    const first = remaining.values().next().value as string;
    const queue = [first];
    const component: string[] = [];
    remaining.delete(first);
    while (queue.length) {
      const current = queue.shift()!;
      component.push(current);
      for (const neighbor of adjacency.get(current) ?? []) {
        if (remaining.delete(neighbor)) queue.push(neighbor);
      }
    }
    components.push(component);
  }

  const positionIndex = new Map(layout.map((item, index) => [item.id, index]));
  let currentScore = scoreLayout(layout, relations);
  const before = currentScore.crossings;

  for (let pass = 0; pass < 6; pass++) {
    let improved = false;
    for (const component of components) {
      if (component.length < 3) continue;
      const root = [...component].sort(
        (a, b) => (adjacency.get(b)?.size ?? 0) - (adjacency.get(a)?.size ?? 0)
      )[0];
      const candidates = component.filter((id) => id !== root).sort();

      for (let i = 0; i < candidates.length; i++) {
        for (let j = i + 1; j < candidates.length; j++) {
          const firstIndex = positionIndex.get(candidates[i]);
          const secondIndex = positionIndex.get(candidates[j]);
          if (firstIndex === undefined || secondIndex === undefined) continue;

          const firstPosition = layout[firstIndex].position;
          layout[firstIndex].position = layout[secondIndex].position;
          layout[secondIndex].position = firstPosition;
          const nextScore = scoreLayout(layout, relations);
          const isBetter =
            nextScore.crossings < currentScore.crossings ||
            (nextScore.crossings === currentScore.crossings &&
              nextScore.edgeLength < currentScore.edgeLength - 1);

          if (isBetter) {
            currentScore = nextScore;
            improved = true;
          } else {
            const swappedPosition = layout[firstIndex].position;
            layout[firstIndex].position = layout[secondIndex].position;
            layout[secondIndex].position = swappedPosition;
          }
        }
      }
    }
    if (!improved) break;
  }

  return { layout, before, after: currentScore.crossings };
}

/** Nombre de paires de nœuds qui se chevauchent. */
function countOverlaps(seed: SeedPosition[]): number {
  let count = 0;
  for (let i = 0; i < seed.length; i++) {
    for (let j = i + 1; j < seed.length; j++) {
      const dx = Math.abs(seed[j].position.x - seed[i].position.x);
      const dy = Math.abs(seed[j].position.y - seed[i].position.y);
      if (dx < CARD_WIDTH && dy < CARD_HEIGHT) count++;
    }
  }
  return count;
}

const nodeTypes = { entity: GraphNodeCard };

export function GraphCanvas({
  graphId,
  dbNodes,
  dbRelations,
  nodeOptions,
}: {
  graphId: string;
  dbNodes: DbNode[];
  dbRelations: DbRelation[];
  nodeOptions: NodeOption[];
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const rf = useReactFlow();

  const [nodes, setNodes, onNodesChange] = useNodesState(buildNodes(dbNodes));
  const [edges, setEdges, onEdgesChange] = useEdgesState(buildEdges(dbRelations));

  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [kinds, setKinds] = React.useState<Set<string>>(new Set(NODE_KINDS));
  const [relTypes, setRelTypes] = React.useState<Set<string>>(
    new Set(Object.keys(RELATION_TYPE_LABELS))
  );
  const [focusNeighbors, setFocusNeighbors] = React.useState(false);
  const [search, setSearch] = React.useState("");
  const [showEdgeLabels, setShowEdgeLabels] = React.useState(false);
  const [view, setView] = React.useState("all");
  const [hoveredEdgeId, setHoveredEdgeId] = React.useState<string | null>(null);

  const [addNodeOpen, setAddNodeOpen] = React.useState(false);
  const [relationDialog, setRelationDialog] = React.useState<{
    source?: string;
    target?: string;
  } | null>(null);
  const [deleteNodeId, setDeleteNodeId] = React.useState<string | null>(null);
  const [deleteEdgeId, setDeleteEdgeId] = React.useState<string | null>(null);

  // Resynchronise avec la base après une mutation (router.refresh renvoie de nouvelles props).
  React.useEffect(() => {
    setNodes(buildNodes(dbNodes));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dbNodes]);
  React.useEffect(() => {
    setEdges(buildEdges(dbRelations));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dbRelations]);

  // Adjacence (voisins directs) calculée depuis les données stables.
  const adjacency = React.useMemo(() => {
    const map = new Map<string, Set<string>>();
    for (const r of dbRelations) {
      if (!map.has(r.sourceNodeId)) map.set(r.sourceNodeId, new Set());
      if (!map.has(r.targetNodeId)) map.set(r.targetNodeId, new Set());
      map.get(r.sourceNodeId)!.add(r.targetNodeId);
      map.get(r.targetNodeId)!.add(r.sourceNodeId);
    }
    return map;
  }, [dbRelations]);

  // Visibilité (filtres + vue active) via le flag `hidden`.
  React.useEffect(() => {
    const q = search.trim().toLowerCase();
    const neighbors =
      focusNeighbors && selectedId ? (adjacency.get(selectedId) ?? new Set<string>()) : null;

    // Types de relations effectifs : filtre manuel ∩ vue active.
    const activeView = GRAPH_VIEWS.find((v) => v.id === view) ?? GRAPH_VIEWS[0];
    const effTypes = new Set(
      [...relTypes].filter((t) => !activeView.types || activeView.types.includes(t))
    );

    const nodeVisible = (id: string, kind: string, label: string) => {
      if (!kinds.has(kind)) return false;
      if (q && !label.toLowerCase().includes(q)) return false;
      if (neighbors && id !== selectedId && !neighbors.has(id)) return false;
      return true;
    };

    const visibleById = new Map<string, boolean>();
    for (const node of dbNodes) {
      visibleById.set(node.id, nodeVisible(node.id, node.type, node.label));
    }

    // Dans une vue catégorielle, on masque les nœuds sans aucune relation visible.
    const hasVisibleEdge = new Set<string>();
    for (const r of dbRelations) {
      if (
        effTypes.has(r.type) &&
        visibleById.get(r.sourceNodeId) &&
        visibleById.get(r.targetNodeId)
      ) {
        hasVisibleEdge.add(r.sourceNodeId);
        hasVisibleEdge.add(r.targetNodeId);
      }
    }
    const finalVisible = (id: string) => {
      if (!visibleById.get(id)) return false;
      if (activeView.types && !hasVisibleEdge.has(id) && id !== selectedId) return false;
      return true;
    };

    setNodes((prev) =>
      prev.map((n) => ({
        ...n,
        hidden: !finalVisible(n.id),
        selected: n.id === selectedId,
        data: {
          ...n.data,
          isConnected:
            !!selectedId && (n.id === selectedId || adjacency.get(selectedId)?.has(n.id)),
          isDimmed: !!selectedId && n.id !== selectedId && !adjacency.get(selectedId)?.has(n.id),
        },
      }))
    );
    setEdges((prev) =>
      prev.map((e) => {
        const relType = (e.data?.type as string) ?? "";
        const family = relFamilyOf(relType);
        const isConnected = !!selectedId && (e.source === selectedId || e.target === selectedId);
        const isHovered = e.id === hoveredEdgeId;
        const isDimmed = !!selectedId && !isConnected && !isHovered;
        const visible = effTypes.has(relType) && finalVisible(e.source) && finalVisible(e.target);
        const showLabel = showEdgeLabels || isConnected || isHovered;
        const baseLabel = RELATION_TYPE_LABELS[relType] ?? relType;
        const desc = (e.data?.description as string | null) ?? null;
        const label = showLabel
          ? isHovered && desc
            ? `${baseLabel} · ${desc.length > 60 ? `${desc.slice(0, 60)}…` : desc}`
            : baseLabel
          : undefined;
        const highlight = isConnected || isHovered;
        const color = highlight ? family.bright : family.color;
        return {
          ...e,
          label,
          hidden: !visible,
          animated: false,
          markerEnd: { type: MarkerType.ArrowClosed, width: 12, height: 12, color },
          style: {
            ...e.style,
            stroke: color,
            strokeWidth: isHovered ? 2.6 : isConnected ? 2.2 : 1.35,
            opacity: isDimmed ? 0.1 : highlight ? 1 : selectedId ? 0.3 : 0.62,
          },
          labelStyle: {
            fill: highlight ? family.bright : "var(--color-text-muted)",
            fontSize: 10,
            fontWeight: 600,
          },
          labelBgStyle: { fill: "var(--color-surface)", fillOpacity: 0.96 },
          labelBgPadding: [5, 3] as [number, number],
          labelBgBorderRadius: 4,
        };
      })
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    kinds,
    relTypes,
    search,
    focusNeighbors,
    selectedId,
    adjacency,
    showEdgeLabels,
    dbNodes,
    dbRelations,
    view,
    hoveredEdgeId,
  ]);

  // Focus initial (?focus=nodeId)
  const focusParam = searchParams.get("focus");
  const didFocus = React.useRef(false);
  React.useEffect(() => {
    if (didFocus.current || !focusParam) return;
    const target = dbNodes.find((n) => n.id === focusParam);
    if (target) {
      didFocus.current = true;
      setSelectedId(focusParam);
      setTimeout(() => {
        rf.setCenter(target.positionX + 90, target.positionY + 20, { zoom: 1.1, duration: 600 });
      }, 100);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusParam, dbNodes]);

  const onNodeClick: NodeMouseHandler = React.useCallback((_e, node) => {
    setSelectedId(node.id);
  }, []);

  const onPaneClick = React.useCallback(() => {
    setSelectedId(null);
    setFocusNeighbors(false);
  }, []);

  const onEdgeClick = React.useCallback((_e: React.MouseEvent, edge: Edge) => {
    setDeleteEdgeId(edge.id);
  }, []);

  const onEdgeMouseEnter = React.useCallback((_e: React.MouseEvent, edge: Edge) => {
    setHoveredEdgeId(edge.id);
  }, []);
  const onEdgeMouseLeave = React.useCallback(() => setHoveredEdgeId(null), []);

  // Double-clic sur un nœud : ouvre directement sa fiche.
  const onNodeDoubleClick: NodeMouseHandler = React.useCallback(
    (_e, node) => {
      const d = node.data as { companyId?: string | null; themeId?: string | null };
      if (d.companyId) router.push(`/companies/${d.companyId}`);
      else if (d.themeId) router.push(`/themes/${d.themeId}`);
    },
    [router]
  );

  const onNodeDragStop = React.useCallback(
    (_e: MouseEvent | TouchEvent, node: Node) => {
      saveNodePositions(graphId, [
        { id: node.id, positionX: node.position.x, positionY: node.position.y },
      ]);
    },
    [graphId]
  );

  const applyLayout = React.useCallback(
    async (layout: SeedPosition[], message?: string) => {
      const positionById = new Map(layout.map((item) => [item.id, item.position]));
      setNodes((current) =>
        current.map((node) => ({ ...node, position: positionById.get(node.id) ?? node.position }))
      );
      await saveNodePositions(
        graphId,
        layout.map(({ id, position }) => ({ id, positionX: position.x, positionY: position.y }))
      );
      requestAnimationFrame(() => rf.fitView({ duration: 550, padding: 0.2 }));
      if (message) toast(message);
    },
    [graphId, rf, setNodes, toast]
  );

  const organizeGraph = React.useCallback(async () => {
    const seed = relaxCollisions(buildConcentricLayout(dbNodes, dbRelations));
    const optimized = minimizeEdgeCrossings(seed, dbRelations, dbNodes);
    const improvement = optimized.before - optimized.after;
    await applyLayout(
      optimized.layout,
      improvement > 0
        ? `Carte réorganisée : ${improvement} croisement${improvement > 1 ? "s" : ""} supprimé${improvement > 1 ? "s" : ""}.`
        : "Carte réorganisée avec la disposition la plus claire trouvée."
    );
  }, [dbNodes, dbRelations, applyLayout]);

  // À l'ouverture : si trop de nœuds se chevauchent, on les sépare doucement
  // (sans réorganiser — les positions manuelles sont respectées).
  const didAutoRelax = React.useRef(false);
  React.useEffect(() => {
    if (didAutoRelax.current || dbNodes.length === 0) return;
    didAutoRelax.current = true;
    const seed = dbNodes.map((n) => ({
      id: n.id,
      position: { x: n.positionX, y: n.positionY },
    }));
    if (countOverlaps(seed) >= 5) {
      applyLayout(relaxCollisions(seed));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dbNodes]);

  const onConnect = React.useCallback((c: Connection) => {
    if (c.source && c.target && c.source !== c.target) {
      setRelationDialog({ source: c.source, target: c.target });
    }
  }, []);

  const toggleKind = (k: string) =>
    setKinds((prev) => {
      const next = new Set(prev);
      if (next.has(k)) next.delete(k);
      else next.add(k);
      return next;
    });

  const toggleRelType = (t: string) =>
    setRelTypes((prev) => {
      const next = new Set(prev);
      if (next.has(t)) next.delete(t);
      else next.add(t);
      return next;
    });

  const changeView = (nextView: string) => {
    setView(nextView);
    if (nextView === "all") {
      setKinds(new Set(NODE_KINDS));
      setRelTypes(new Set(Object.keys(RELATION_TYPE_LABELS)));
      setSearch("");
      setFocusNeighbors(false);
    }
  };

  const selectedNode = React.useMemo(
    () => dbNodes.find((n) => n.id === selectedId) ?? null,
    [dbNodes, selectedId]
  );

  const panelRelations: PanelRelation[] = React.useMemo(() => {
    if (!selectedId) return [];
    return dbRelations
      .filter((r) => r.sourceNodeId === selectedId || r.targetNodeId === selectedId)
      .map((r) => {
        const isOut = r.sourceNodeId === selectedId;
        const otherId = isOut ? r.targetNodeId : r.sourceNodeId;
        const other = dbNodes.find((n) => n.id === otherId);
        return {
          id: r.id,
          type: r.type,
          direction: isOut ? ("out" as const) : ("in" as const),
          otherId,
          otherLabel: other?.label ?? "?",
          otherKind: other?.type ?? "TENDANCE",
        };
      });
  }, [selectedId, dbRelations, dbNodes]);

  if (dbNodes.length === 0) {
    return (
      <div className="p-10">
        <EmptyState
          icon={Share2}
          title="Le graphe est vide"
          description="Crée des entreprises et des thèmes, puis relie-les. Ils apparaîtront automatiquement ici."
        />
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <GraphFilters
        view={view}
        onViewChange={changeView}
        kinds={kinds}
        onToggleKind={toggleKind}
        relTypes={relTypes}
        onToggleRelType={toggleRelType}
        focusNeighbors={focusNeighbors}
        onToggleFocus={() => setFocusNeighbors((v) => !v)}
        canFocus={!!selectedId}
        search={search}
        onSearch={setSearch}
        onFit={() => rf.fitView({ duration: 500, padding: 0.2 })}
        showEdgeLabels={showEdgeLabels}
        onToggleEdgeLabels={() => setShowEdgeLabels((value) => !value)}
        onOrganize={organizeGraph}
        onAddNode={() => setAddNodeOpen(true)}
        onAddRelation={() => setRelationDialog({})}
      />

      <div className="relative min-h-0 flex-1">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onNodeClick={onNodeClick}
          onNodeDoubleClick={onNodeDoubleClick}
          onNodeDragStop={onNodeDragStop}
          onEdgeClick={onEdgeClick}
          onEdgeMouseEnter={onEdgeMouseEnter}
          onEdgeMouseLeave={onEdgeMouseLeave}
          onPaneClick={onPaneClick}
          nodeTypes={nodeTypes}
          fitView
          fitViewOptions={{ padding: 0.3 }}
          minZoom={0.2}
          maxZoom={2}
          proOptions={{ hideAttribution: true }}
          className="bg-bg"
        >
          <Background color="var(--color-border)" gap={22} size={1} />
          <Controls className="!border-border" showInteractive={false} />
          <MiniMap
            pannable
            zoomable
            nodeColor={(n) =>
              NODE_KIND_META[(n.data?.kind as string) ?? "TENDANCE"]?.color ?? "#555"
            }
            maskColor="color-mix(in srgb, var(--color-bg) 70%, transparent)"
            className="!border !border-border !bg-surface"
          />
        </ReactFlow>

        <div className="pointer-events-none absolute left-4 top-4 z-[5] hidden rounded-xl border border-border/90 bg-surface/90 px-3 py-2.5 shadow-lg backdrop-blur md:block">
          <div className="flex items-center gap-2 text-xs font-semibold text-text">
            <Network size={14} className="text-accent" aria-hidden="true" />
            Carte relationnelle
          </div>
          <p className="mt-0.5 text-[11px] text-text-faint">
            {dbNodes.length} nœuds · {dbRelations.length} relations
            {selectedNode
              ? ` · ${panelRelations.length} liens pour ${selectedNode.label}`
              : " · Sélectionnez un nœud pour lire son contexte"}
          </p>
          <div className="mt-2 space-y-1 border-t border-border/70 pt-2">
            {REL_FAMILIES.map((f) => (
              <div key={f.id} className="flex items-center gap-2 text-[11px] text-text-muted">
                <span
                  className="h-0.5 w-5 flex-shrink-0 rounded-full"
                  style={{ background: f.color }}
                  aria-hidden="true"
                />
                {f.label}
              </div>
            ))}
            <div className="flex items-center gap-2 pt-0.5 text-[10px] text-text-faint">
              <svg width="20" height="2" aria-hidden="true" className="flex-shrink-0">
                <line
                  x1="0"
                  y1="1"
                  x2="20"
                  y2="1"
                  stroke="var(--color-text-faint)"
                  strokeWidth="1.5"
                  strokeDasharray="4 3"
                />
              </svg>
              Pointillé = lien indirect
            </div>
          </div>
        </div>

        {selectedNode && (
          <div className="absolute right-0 top-0 z-10 hidden h-full w-80 border-l border-border shadow-xl md:block">
            <GraphDetailsPanel
              node={{
                id: selectedNode.id,
                label: selectedNode.label,
                kind: selectedNode.type,
                description: selectedNode.description,
                companyId: selectedNode.companyId,
                themeId: selectedNode.themeId,
                country: selectedNode.country,
                peaEligible: selectedNode.peaEligible,
              }}
              relations={panelRelations}
              onClose={() => setSelectedId(null)}
              onSelectNode={(id) => setSelectedId(id)}
              onAddRelation={() => setRelationDialog({ source: selectedNode.id })}
              onDeleteNode={() => setDeleteNodeId(selectedNode.id)}
              onAddNote={() =>
                quickCreateNote({
                  companyId: selectedNode.companyId ?? undefined,
                  themeId: selectedNode.themeId ?? undefined,
                })
              }
            />
          </div>
        )}

        {/* Panneau mobile (drawer bas) */}
        {selectedNode && (
          <div className="absolute inset-x-0 bottom-0 z-10 max-h-[60%] border-t border-border bg-surface shadow-xl md:hidden">
            <GraphDetailsPanel
              node={{
                id: selectedNode.id,
                label: selectedNode.label,
                kind: selectedNode.type,
                description: selectedNode.description,
                companyId: selectedNode.companyId,
                themeId: selectedNode.themeId,
                country: selectedNode.country,
                peaEligible: selectedNode.peaEligible,
              }}
              relations={panelRelations}
              onClose={() => setSelectedId(null)}
              onSelectNode={(id) => setSelectedId(id)}
              onAddRelation={() => setRelationDialog({ source: selectedNode.id })}
              onDeleteNode={() => setDeleteNodeId(selectedNode.id)}
              onAddNote={() =>
                quickCreateNote({
                  companyId: selectedNode.companyId ?? undefined,
                  themeId: selectedNode.themeId ?? undefined,
                })
              }
            />
          </div>
        )}
      </div>

      {/* Dialogs */}
      <Dialog
        open={addNodeOpen}
        onClose={() => setAddNodeOpen(false)}
        title="Nouveau nœud libre"
        className="max-w-md"
      >
        <NodeForm graphId={graphId} onDone={() => setAddNodeOpen(false)} />
      </Dialog>

      <Dialog
        open={!!relationDialog}
        onClose={() => setRelationDialog(null)}
        title="Nouvelle relation"
        className="max-w-xl"
      >
        {relationDialog && (
          <RelationForm
            nodes={nodeOptions}
            defaultSourceNodeId={relationDialog.source}
            defaultTargetNodeId={relationDialog.target}
            onDone={() => setRelationDialog(null)}
          />
        )}
      </Dialog>

      <ConfirmDialog
        open={!!deleteNodeId}
        onClose={() => setDeleteNodeId(null)}
        title="Supprimer le nœud ?"
        description="Le nœud et ses relations seront supprimés."
        onConfirm={async () => {
          if (!deleteNodeId) return;
          const res = await deleteNode(deleteNodeId);
          if (res.ok) {
            toast("Nœud supprimé.");
            setSelectedId(null);
            router.refresh();
          } else {
            toast(res.error, "error");
          }
        }}
      />

      <ConfirmDialog
        open={!!deleteEdgeId}
        onClose={() => setDeleteEdgeId(null)}
        title="Supprimer la relation ?"
        description="Cette relation sera retirée du graphe."
        onConfirm={async () => {
          if (!deleteEdgeId) return;
          const res = await deleteRelation(deleteEdgeId);
          if (res.ok) {
            toast("Relation supprimée.");
            router.refresh();
          } else {
            toast(res.error, "error");
          }
        }}
      />
    </div>
  );
}
