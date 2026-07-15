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
  SelectionMode,
  type Node,
  type Edge,
  type Connection,
  type NodeMouseHandler,
} from "@xyflow/react";
import { GraphNodeCard } from "./GraphNodeCard";
import { GraphBlockNode } from "./GraphBlockNode";
import { GraphBlockForm, type GraphBlockDraft } from "./GraphBlockForm";
import { GraphFilters } from "./GraphFilters";
import { GraphLoader } from "./GraphLoader";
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
import { ChevronDown, ChevronUp, Network, Share2 } from "lucide-react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { graphViewLabels, labelFor, relationTypeLabels } from "@/components/i18n/domainLabels";

interface DbNode {
  id: string;
  label: string;
  type: string;
  description: string | null;
  positionX: number;
  positionY: number;
  width: number | null;
  height: number | null;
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
    type: n.type === "BLOC" ? "block" : "entity",
    position: { x: n.positionX, y: n.positionY },
    style: n.type === "BLOC" ? { width: n.width ?? 280, height: n.height ?? 160 } : undefined,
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
const FIT_VIEW_OPTIONS = { padding: 0.3 };
const PRO_OPTIONS = { hideAttribution: true };
const SELECTION_PAN_BUTTONS = [1, 2];

/**
 * Détecte des communautés (regroupements par affinité) via la phase de
 * déplacement local de Louvain : maximise la modularité en déplaçant chaque
 * nœud dans la communauté de ses voisins qui offre le meilleur gain.
 * Retourne, pour chaque nœud, une clé de communauté stable.
 */
function detectCommunities(dbNodes: DbNode[], relations: DbRelation[]): Map<string, string> {
  const ids = dbNodes.map((n) => n.id);
  const index = new Map(ids.map((id, i) => [id, i]));
  const n = ids.length;

  // Adjacence pondérée (les liens parallèles s'additionnent).
  const adj: Array<Map<number, number>> = Array.from({ length: n }, () => new Map());
  let m2 = 0; // 2·m (somme des degrés)
  for (const r of relations) {
    const a = index.get(r.sourceNodeId);
    const b = index.get(r.targetNodeId);
    if (a === undefined || b === undefined || a === b) continue;
    adj[a].set(b, (adj[a].get(b) ?? 0) + 1);
    adj[b].set(a, (adj[b].get(a) ?? 0) + 1);
    m2 += 2;
  }

  // Aucun lien : chaque nœud est sa propre communauté.
  if (m2 === 0) return new Map(ids.map((id) => [id, id]));

  const degree = adj.map((neighbors) => [...neighbors.values()].reduce((s, w) => s + w, 0));
  const community = ids.map((_, i) => i); // chacun dans sa propre communauté au départ
  const sigmaTot = degree.slice(); // somme des degrés par communauté

  let improved = true;
  let passes = 0;
  while (improved && passes < 20) {
    improved = false;
    passes++;
    for (let i = 0; i < n; i++) {
      const ci = community[i];
      const ki = degree[i];

      // Poids de i vers chaque communauté voisine.
      const weightToComm = new Map<number, number>();
      for (const [j, w] of adj[i]) {
        const cj = community[j];
        weightToComm.set(cj, (weightToComm.get(cj) ?? 0) + w);
      }

      // On retire i de sa communauté avant d'évaluer les gains.
      sigmaTot[ci] -= ki;

      let bestComm = ci;
      let bestGain = (weightToComm.get(ci) ?? 0) - (sigmaTot[ci] * ki) / m2;
      for (const [c, wIC] of weightToComm) {
        const gain = wIC - (sigmaTot[c] * ki) / m2;
        if (gain > bestGain + 1e-9) {
          bestGain = gain;
          bestComm = c;
        }
      }

      community[i] = bestComm;
      sigmaTot[bestComm] += ki;
      if (bestComm !== ci) improved = true;
    }
  }

  // La valeur `community[i]` est un identifiant de groupe stable → clé lisible.
  return new Map(ids.map((id, i) => [id, ids[community[i]]]));
}

interface Cluster {
  key: string;
  ids: string[];
  radius: number;
  local: Map<string, { x: number; y: number }>;
}

/**
 * Dispose un cluster en anneaux concentriques autour de son hub.
 * `preferredRoot` force le centre (ex. le nœud thème/secteur ancre du cluster) ;
 * sinon on prend le nœud au plus fort degré interne.
 */
function layoutCluster(
  ids: string[],
  adjacency: Map<string, Set<string>>,
  byId: Map<string, DbNode>,
  preferredRoot?: string
): Cluster {
  const idSet = new Set(ids);
  const local = new Map<string, { x: number; y: number }>();

  if (ids.length === 1) {
    local.set(ids[0], { x: 0, y: 0 });
    return { key: ids[0], ids, radius: CARD_WIDTH / 2, local };
  }

  // Degré intra-cluster pour choisir le hub le plus central du groupe.
  const intraDegree = (id: string) => {
    let d = 0;
    for (const nb of adjacency.get(id) ?? []) if (idSet.has(nb)) d++;
    return d;
  };
  const root =
    preferredRoot && idSet.has(preferredRoot)
      ? preferredRoot
      : [...ids].sort((a, b) => {
          const diff = intraDegree(b) - intraDegree(a);
          return diff || (byId.get(a)?.label ?? "").localeCompare(byId.get(b)?.label ?? "", "fr");
        })[0];

  // Niveaux BFS depuis le hub, en restant dans la communauté.
  const levels = new Map<string, number>([[root, 0]]);
  const queue = [root];
  while (queue.length) {
    const current = queue.shift()!;
    for (const neighbor of adjacency.get(current) ?? []) {
      if (idSet.has(neighbor) && !levels.has(neighbor)) {
        levels.set(neighbor, (levels.get(current) ?? 0) + 1);
        queue.push(neighbor);
      }
    }
  }

  local.set(root, { x: 0, y: 0 });
  const byLevel = new Map<number, string[]>();
  for (const id of ids) {
    if (id === root) continue;
    const level = levels.get(id) ?? 1; // sous-graphe non connexe : anneau extérieur
    const items = byLevel.get(level) ?? [];
    items.push(id);
    byLevel.set(level, items);
  }

  let outerRadius = CARD_WIDTH / 2;
  for (const [level, levelIds] of [...byLevel.entries()].sort(([a], [b]) => a - b)) {
    levelIds.sort((a, b) => {
      const diff = intraDegree(b) - intraDegree(a);
      return diff || (byId.get(a)?.label ?? "").localeCompare(byId.get(b)?.label ?? "", "fr");
    });
    const ringSize = 12;
    for (let ring = 0; ring < Math.ceil(levelIds.length / ringSize); ring++) {
      const ringIds = levelIds.slice(ring * ringSize, (ring + 1) * ringSize);
      const radius = Math.max(255 + (level - 1) * 210 + ring * 205, ringIds.length * 40);
      outerRadius = Math.max(outerRadius, radius);
      ringIds.forEach((id, i) => {
        const angle = -Math.PI / 2 + (i / ringIds.length) * Math.PI * 2;
        local.set(id, { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius });
      });
    }
  }

  return { key: root, ids, radius: outerRadius + CARD_WIDTH / 2, local };
}

// Type de nœud servant d'étiquette/centre d'un cluster, par priorité
// décroissante : un thème d'abord, puis un secteur.
const ANCHOR_TYPE_PRIORITY: Record<string, number> = { THEME: 0, SECTEUR: 1 };

/**
 * Choisit le centre visuel d'une communauté : son nœud thème/secteur (par
 * priorité, puis degré interne) s'il en existe un — il sert d'étiquette au
 * cluster — sinon le nœud au plus fort degré (choisi par layoutCluster).
 */
function pickClusterCenter(
  ids: string[],
  adjacency: Map<string, Set<string>>,
  byId: Map<string, DbNode>
): string | undefined {
  const idSet = new Set(ids);
  const intraDegree = (id: string) => {
    let d = 0;
    for (const nb of adjacency.get(id) ?? []) if (idSet.has(nb)) d++;
    return d;
  };
  const anchors = ids.filter((id) => (byId.get(id)?.type ?? "") in ANCHOR_TYPE_PRIORITY);
  if (anchors.length === 0) return undefined;
  return anchors.sort((a, b) => {
    const pa = ANCHOR_TYPE_PRIORITY[byId.get(a)!.type];
    const pb = ANCHOR_TYPE_PRIORITY[byId.get(b)!.type];
    return pa - pb || intraDegree(b) - intraDegree(a);
  })[0];
}

/**
 * Layout par affinité : les communautés (Louvain) forment des clusters
 * équilibrés et sémantiquement cohérents ; chaque cluster gravite autour de son
 * thème/secteur (quand il y en a un) qui lui sert d'étiquette. Les clusters sont
 * répartis en étagères espacées pour se lire comme des groupes distincts.
 */
function buildClusteredLayout(dbNodes: DbNode[], relations: DbRelation[]) {
  const byId = new Map(dbNodes.map((node) => [node.id, node]));

  const adjacency = new Map<string, Set<string>>();
  for (const node of dbNodes) adjacency.set(node.id, new Set());
  for (const relation of relations) {
    adjacency.get(relation.sourceNodeId)?.add(relation.targetNodeId);
    adjacency.get(relation.targetNodeId)?.add(relation.sourceNodeId);
  }

  const communities = detectCommunities(dbNodes, relations);
  const groups = new Map<string, string[]>();
  for (const node of dbNodes) {
    const key = communities.get(node.id) ?? node.id;
    (groups.get(key) ?? groups.set(key, []).get(key)!).push(node.id);
  }

  const clusters = [...groups.values()]
    .map((ids) => layoutCluster(ids, adjacency, byId, pickClusterCenter(ids, adjacency, byId)))
    .sort((a, b) => b.ids.length - a.ids.length || b.radius - a.radius);

  // Empilage en étagères : largeur cible ~ carrée par rapport à l'aire totale.
  const gap = 260;
  const maxDiameter = clusters.reduce((m, c) => Math.max(m, c.radius * 2), 0);
  const totalArea = clusters.reduce((s, c) => s + (c.radius * 2 + gap) ** 2, 0);
  const targetWidth = Math.max(maxDiameter, Math.sqrt(totalArea) * 1.4);

  const positions = new Map<string, { x: number; y: number }>();
  let cursorX = 0;
  let rowY = 0;
  let rowHeight = 0;
  for (const cluster of clusters) {
    const diameter = cluster.radius * 2;
    if (cursorX > 0 && cursorX + diameter > targetWidth) {
      cursorX = 0;
      rowY += rowHeight + gap;
      rowHeight = 0;
    }
    const centerX = cursorX + cluster.radius;
    const centerY = rowY + cluster.radius;
    for (const [id, point] of cluster.local) {
      positions.set(id, {
        x: centerX + point.x - CARD_WIDTH / 2,
        y: centerY + point.y - CARD_HEIGHT / 2,
      });
    }
    cursorX += diameter + gap;
    rowHeight = Math.max(rowHeight, diameter);
  }

  return {
    layout: dbNodes.map((node) => ({
      id: node.id,
      position: positions.get(node.id) ?? { x: 0, y: 0 },
    })),
    groups: [...groups.values()],
    communityCount: groups.size,
  };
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
 * Rend la main au navigateur pour qu'il puisse repeindre (barre de progression).
 * On privilégie requestAnimationFrame (cadence l'affichage) mais on double avec
 * un setTimeout : rAF est TOTALEMENT suspendu quand l'onglet est masqué, ce qui
 * figerait la réorganisation. Le filet garantit qu'on avance quand même.
 */
function nextFrame(): Promise<void> {
  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      resolve();
    };
    requestAnimationFrame(finish);
    setTimeout(finish, 32);
  });
}

/**
 * Échange les places des nœuds au sein de chaque composante jusqu'à ce qu'aucun
 * échange ne réduise davantage les croisements. À égalité, les liens courts gagnent.
 * Asynchrone : rend la main toutes ~40 ms pour ne pas figer l'UI et alimenter la
 * barre de progression via `onProgress` (0 → 1).
 */
async function minimizeEdgeCrossings(
  seed: SeedPosition[],
  relations: DbRelation[],
  dbNodes: DbNode[],
  groups?: string[][],
  onProgress?: (fraction: number) => void
): Promise<{ layout: SeedPosition[]; before: number; after: number }> {
  const layout = seed.map(({ id, position }) => ({ id, position: { ...position } }));
  const adjacency = new Map(dbNodes.map((node) => [node.id, new Set<string>()]));
  for (const relation of relations) {
    adjacency.get(relation.sourceNodeId)?.add(relation.targetNodeId);
    adjacency.get(relation.targetNodeId)?.add(relation.sourceNodeId);
  }

  // Les échanges restent cantonnés à chaque groupe fourni (communautés) pour
  // ne pas défaire les clusters. À défaut, on retombe sur les composantes.
  let components = groups;
  if (!components) {
    const remaining = new Set(dbNodes.map((node) => node.id));
    components = [];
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
  }

  const positionIndex = new Map(layout.map((item, index) => [item.id, index]));
  let currentScore = scoreLayout(layout, relations);
  const before = currentScore.crossings;

  const PASSES = 6;
  const totalUnits =
    PASSES *
    components.reduce((sum, c) => {
      const k = Math.max(0, c.length - 1);
      return sum + (k * (k - 1)) / 2;
    }, 0);
  let done = 0;
  let lastYield = performance.now();

  for (let pass = 0; pass < PASSES; pass++) {
    let improved = false;
    for (const component of components) {
      if (component.length < 3) continue;
      const root = [...component].sort(
        (a, b) => (adjacency.get(b)?.size ?? 0) - (adjacency.get(a)?.size ?? 0)
      )[0];
      const candidates = component.filter((id) => id !== root).sort();

      for (let i = 0; i < candidates.length; i++) {
        for (let j = i + 1; j < candidates.length; j++) {
          done++;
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

          if (performance.now() - lastYield > 40) {
            onProgress?.(totalUnits ? Math.min(0.99, done / totalUnits) : 1);
            await nextFrame();
            lastYield = performance.now();
          }
        }
      }
    }
    if (!improved) break;
  }

  onProgress?.(1);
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

const nodeTypes = { entity: GraphNodeCard, block: GraphBlockNode };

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
  const { locale } = useLanguage();
  const copy = React.useMemo(
    () =>
      ({
        fr: {
          analyze: "Analyse des affinités…",
          communities: "Regroupement des communautés…",
          spacing: "Espacement des nœuds…",
          crossings: "Réduction des croisements…",
          applying: "Application de la disposition…",
          organized: "Carte réorganisée en {count} groupe(s) par affinité.",
          emptyTitle: "Le graphe est vide",
          emptyDescription: "Ajoute un nœud ou dessine un bloc pour commencer.",
          drawArea: "Zone de dessin d'un bloc",
          drawHelp:
            "Clique pour un bloc standard ou fais glisser pour le dimensionner · Échap pour annuler",
          relationshipMap: "Carte relationnelle",
          linksFor: "liens pour",
          selectContext: "Sélectionnez un nœud pour lire son contexte",
          indirect: "Pointillé = lien indirect",
          newNode: "Nouveau nœud libre",
          newBlock: "Nouveau bloc",
          blockDescription:
            "Ce bloc pourra être déplacé, sélectionné avec d'autres nœuds et relié au graphe.",
          newRelation: "Nouvelle relation",
          deleteNode: "Supprimer le nœud ?",
          deleteNodeDescription: "Le nœud et ses relations seront supprimés.",
          nodeDeleted: "Nœud supprimé.",
          deleteRelation: "Supprimer la relation ?",
          deleteRelationDescription: "Cette relation sera retirée du graphe.",
          relationDeleted: "Relation supprimée.",
          nodes: "nœuds",
          relations: "relations",
        },
        en: {
          analyze: "Analyzing affinities…",
          communities: "Grouping communities…",
          spacing: "Spacing nodes…",
          crossings: "Reducing crossings…",
          applying: "Applying layout…",
          organized: "Map organized into {count} affinity group(s).",
          emptyTitle: "The graph is empty",
          emptyDescription: "Add a node or draw a block to get started.",
          drawArea: "Block drawing area",
          drawHelp: "Click for a standard block or drag to size it · Esc to cancel",
          relationshipMap: "Relationship map",
          linksFor: "links for",
          selectContext: "Select a node to view its context",
          indirect: "Dotted = indirect link",
          newNode: "New free node",
          newBlock: "New block",
          blockDescription:
            "This block can be moved, selected with other nodes, and connected to the graph.",
          newRelation: "New relationship",
          deleteNode: "Delete node?",
          deleteNodeDescription: "The node and its relationships will be deleted.",
          nodeDeleted: "Node deleted.",
          deleteRelation: "Delete relationship?",
          deleteRelationDescription: "This relationship will be removed from the graph.",
          relationDeleted: "Relationship deleted.",
          nodes: "nodes",
          relations: "relationships",
        },
        de: {
          analyze: "Affinitäten werden analysiert…",
          communities: "Communitys werden gruppiert…",
          spacing: "Knoten werden verteilt…",
          crossings: "Kreuzungen werden reduziert…",
          applying: "Layout wird angewendet…",
          organized: "Karte in {count} Affinitätsgruppe(n) angeordnet.",
          emptyTitle: "Der Graph ist leer",
          emptyDescription: "Füge einen Knoten hinzu oder zeichne einen Block.",
          drawArea: "Zeichenbereich für einen Block",
          drawHelp: "Klicken für einen Standardblock oder ziehen zum Skalieren · Esc zum Abbrechen",
          relationshipMap: "Beziehungsgraph",
          linksFor: "Verbindungen für",
          selectContext: "Wähle einen Knoten, um seinen Kontext zu sehen",
          indirect: "Gepunktet = indirekte Verbindung",
          newNode: "Neuer freier Knoten",
          newBlock: "Neuer Block",
          blockDescription:
            "Dieser Block kann verschoben, mit anderen Knoten ausgewählt und mit dem Graph verbunden werden.",
          newRelation: "Neue Beziehung",
          deleteNode: "Knoten löschen?",
          deleteNodeDescription: "Der Knoten und seine Beziehungen werden gelöscht.",
          nodeDeleted: "Knoten gelöscht.",
          deleteRelation: "Beziehung löschen?",
          deleteRelationDescription: "Diese Beziehung wird aus dem Graph entfernt.",
          relationDeleted: "Beziehung gelöscht.",
          nodes: "Knoten",
          relations: "Beziehungen",
        },
      })[locale],
    [locale]
  );
  const rf = useReactFlow();

  const [nodes, setNodes, onNodesChange] = useNodesState(buildNodes(dbNodes));
  const [edges, setEdges, onEdgesChange] = useEdgesState(buildEdges(dbRelations));

  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [selectedIds, setSelectedIds] = React.useState<Set<string>>(new Set());
  const [selectionMode, setSelectionMode] = React.useState(false);
  const [drawingBlock, setDrawingBlock] = React.useState(false);
  const [drawStart, setDrawStart] = React.useState<{
    clientX: number;
    clientY: number;
    localX: number;
    localY: number;
  } | null>(null);
  const [drawCurrent, setDrawCurrent] = React.useState<{ localX: number; localY: number } | null>(
    null
  );
  const [blockDraft, setBlockDraft] = React.useState<GraphBlockDraft | null>(null);
  const [kinds, setKinds] = React.useState<Set<string>>(new Set(NODE_KINDS));
  const [relTypes, setRelTypes] = React.useState<Set<string>>(
    new Set(Object.keys(RELATION_TYPE_LABELS))
  );
  const [focusNeighbors, setFocusNeighbors] = React.useState(false);
  const [search, setSearch] = React.useState("");
  const [showEdgeLabels, setShowEdgeLabels] = React.useState(false);
  const [view, setView] = React.useState("all");
  const [hoveredEdgeId, setHoveredEdgeId] = React.useState<string | null>(null);
  const [legendCollapsed, setLegendCollapsed] = React.useState(true);
  const [loading, setLoading] = React.useState<{
    label: string;
    progress: number | null;
  } | null>(null);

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
    const activeSelectedId = selectedIds.size === 1 ? selectedId : null;
    const neighbors =
      focusNeighbors && activeSelectedId
        ? (adjacency.get(activeSelectedId) ?? new Set<string>())
        : null;

    // Types de relations effectifs : filtre manuel ∩ vue active.
    const activeView = GRAPH_VIEWS.find((v) => v.id === view) ?? GRAPH_VIEWS[0];
    const effTypes = new Set(
      [...relTypes].filter((t) => !activeView.types || activeView.types.includes(t))
    );

    const nodeVisible = (id: string, kind: string, label: string) => {
      if (!kinds.has(kind)) return false;
      if (q && !label.toLowerCase().includes(q)) return false;
      if (neighbors && id !== activeSelectedId && !neighbors.has(id)) return false;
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
      if (activeView.types && !hasVisibleEdge.has(id) && id !== activeSelectedId) return false;
      return true;
    };

    setNodes((prev) =>
      prev.map((n) => ({
        ...n,
        hidden: !finalVisible(n.id),
        data: {
          ...n.data,
          isConnected:
            !!activeSelectedId &&
            (n.id === activeSelectedId || adjacency.get(activeSelectedId)?.has(n.id)),
          isDimmed:
            !!activeSelectedId &&
            n.id !== activeSelectedId &&
            !adjacency.get(activeSelectedId)?.has(n.id),
        },
      }))
    );
    setEdges((prev) =>
      prev.map((e) => {
        const relType = (e.data?.type as string) ?? "";
        const family = relFamilyOf(relType);
        const isConnected =
          !!activeSelectedId && (e.source === activeSelectedId || e.target === activeSelectedId);
        const isHovered = e.id === hoveredEdgeId;
        const isDimmed = !!selectedId && !isConnected && !isHovered;
        const visible = effTypes.has(relType) && finalVisible(e.source) && finalVisible(e.target);
        const showLabel = showEdgeLabels || isConnected || isHovered;
        const baseLabel = labelFor(relationTypeLabels, locale, relType);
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
            opacity: isDimmed ? 0.1 : highlight ? 1 : activeSelectedId ? 0.3 : 0.62,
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
    selectedIds,
    adjacency,
    showEdgeLabels,
    dbNodes,
    dbRelations,
    view,
    hoveredEdgeId,
    locale,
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
      setSelectedIds(new Set([focusParam]));
      setNodes((current) => current.map((node) => ({ ...node, selected: node.id === focusParam })));
      setTimeout(() => {
        rf.setCenter(target.positionX + 90, target.positionY + 20, { zoom: 1.1, duration: 600 });
      }, 100);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusParam, dbNodes]);

  // Changement de graphe : le composant reste monté (router.push). On remet à
  // zéro l'état local puis on attend que React Flow ait mesuré les nouveaux
  // nœuds avant de cadrer toute la nouvelle carte.
  const prevGraphId = React.useRef(graphId);
  React.useEffect(() => {
    if (prevGraphId.current === graphId) return;
    prevGraphId.current = graphId;
    setSelectedId(null);
    setSelectedIds(new Set());
    setFocusNeighbors(false);
    setSearch("");
    setHoveredEdgeId(null);
    didFocus.current = false;

    let fitFrame = 0;
    const measureFrame = requestAnimationFrame(() => {
      fitFrame = requestAnimationFrame(() => {
        void rf.fitView({ duration: 550, padding: 0.3 });
      });
    });

    return () => {
      cancelAnimationFrame(measureFrame);
      cancelAnimationFrame(fitFrame);
    };
  }, [graphId, rf]);

  // Recherche : centre la vue sur le meilleur résultat (préfixe d'abord).
  React.useEffect(() => {
    const q = search.trim().toLowerCase();
    if (!q) return;
    const matches = dbNodes.filter((n) => n.label.toLowerCase().includes(q));
    if (matches.length === 0) return;
    const best = matches.sort((a, b) => {
      const rank = (label: string) => (label.toLowerCase().startsWith(q) ? 0 : 1);
      return rank(a.label) - rank(b.label) || a.label.localeCompare(b.label, "fr");
    })[0];
    const node = rf.getNode(best.id);
    if (node) {
      rf.setCenter(node.position.x + CARD_WIDTH / 2, node.position.y + CARD_HEIGHT / 2, {
        zoom: 1.1,
        duration: 400,
      });
    }
  }, [search, dbNodes, rf]);

  const onSelectionChange = React.useCallback(({ nodes: selectedNodes }: { nodes: Node[] }) => {
    const ids = new Set(selectedNodes.map((node) => node.id));
    const nextSelectedId = selectedNodes.length === 1 ? selectedNodes[0].id : null;

    // React Flow pilote déjà le flag `selected` des nœuds via onNodesChange.
    // Ici, on ne fait que dériver l'état du panneau et des actions groupées :
    // réécrire les nœuds dans ce callback créait une boucle de synchronisation.
    setSelectedIds((current) => {
      if (current.size === ids.size && [...current].every((id) => ids.has(id))) return current;
      return ids;
    });
    setSelectedId((current) => (current === nextSelectedId ? current : nextSelectedId));
    if (!nextSelectedId) setFocusNeighbors((current) => (current ? false : current));
  }, []);

  const clearSelection = React.useCallback(() => {
    setSelectedId(null);
    setSelectedIds(new Set());
    setFocusNeighbors(false);
    setNodes((current) => current.map((node) => ({ ...node, selected: false })));
  }, [setNodes]);

  const selectOnlyNode = React.useCallback(
    (id: string) => {
      setSelectedId(id);
      setSelectedIds(new Set([id]));
      setNodes((current) => current.map((node) => ({ ...node, selected: node.id === id })));
    },
    [setNodes]
  );

  const onNodeClick: NodeMouseHandler = React.useCallback(
    (_event, node) => {
      if (!selectionMode) {
        selectOnlyNode(node.id);
        return;
      }

      const next = new Set(selectedIds);
      if (next.has(node.id)) next.delete(node.id);
      else next.add(node.id);
      setSelectedIds(next);
      setSelectedId(next.size === 1 ? [...next][0] : null);
      if (next.size !== 1) setFocusNeighbors(false);
      setNodes((current) => current.map((item) => ({ ...item, selected: next.has(item.id) })));
    },
    [selectOnlyNode, selectedIds, selectionMode, setNodes]
  );

  const onPaneClick = React.useCallback(() => {
    clearSelection();
  }, [clearSelection]);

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
      const selectedNodes = rf.getNodes().filter((item) => item.selected);
      const movedNodes = selectedNodes.length > 0 ? selectedNodes : [node];
      void saveNodePositions(
        graphId,
        movedNodes.map((item) => ({
          id: item.id,
          positionX: item.position.x,
          positionY: item.position.y,
        }))
      );
    },
    [graphId, rf]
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
    setLoading({ label: copy.analyze, progress: 6 });
    await nextFrame();

    const clustered = buildClusteredLayout(dbNodes, dbRelations);
    setLoading({ label: copy.communities, progress: 24 });
    await nextFrame();

    const seed = relaxCollisions(clustered.layout);
    setLoading({ label: copy.spacing, progress: 42 });
    await nextFrame();

    const optimized = await minimizeEdgeCrossings(
      seed,
      dbRelations,
      dbNodes,
      clustered.groups,
      (fraction) =>
        setLoading({
          label: copy.crossings,
          progress: 42 + Math.round(fraction * 52),
        })
    );

    setLoading({ label: copy.applying, progress: 97 });
    await nextFrame();

    const groupCount = clustered.communityCount;
    await applyLayout(optimized.layout, copy.organized.replace("{count}", String(groupCount)));
    setLoading(null);
  }, [dbNodes, dbRelations, applyLayout, copy]);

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

  React.useEffect(() => {
    if (!drawingBlock) return;
    const cancelDrawing = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setDrawingBlock(false);
      setDrawStart(null);
      setDrawCurrent(null);
    };
    window.addEventListener("keydown", cancelDrawing);
    return () => window.removeEventListener("keydown", cancelDrawing);
  }, [drawingBlock]);

  const onDrawPointerDown = React.useCallback((event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    event.currentTarget.setPointerCapture(event.pointerId);
    setDrawStart({
      clientX: event.clientX,
      clientY: event.clientY,
      localX: event.clientX - bounds.left,
      localY: event.clientY - bounds.top,
    });
    setDrawCurrent({ localX: event.clientX - bounds.left, localY: event.clientY - bounds.top });
  }, []);

  const onDrawPointerMove = React.useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (!drawStart) return;
      const bounds = event.currentTarget.getBoundingClientRect();
      setDrawCurrent({ localX: event.clientX - bounds.left, localY: event.clientY - bounds.top });
    },
    [drawStart]
  );

  const onDrawPointerUp = React.useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (!drawStart) return;
      const widthPx = Math.abs(event.clientX - drawStart.clientX);
      const heightPx = Math.abs(event.clientY - drawStart.clientY);
      setDrawStart(null);
      setDrawCurrent(null);
      if (widthPx < 48 || heightPx < 48) {
        const center = rf.screenToFlowPosition({ x: event.clientX, y: event.clientY });
        setBlockDraft({
          graphId,
          positionX: center.x - 140,
          positionY: center.y - 80,
          width: 280,
          height: 160,
        });
        setDrawingBlock(false);
        return;
      }

      const topLeft = rf.screenToFlowPosition({
        x: Math.min(drawStart.clientX, event.clientX),
        y: Math.min(drawStart.clientY, event.clientY),
      });
      const bottomRight = rf.screenToFlowPosition({
        x: Math.max(drawStart.clientX, event.clientX),
        y: Math.max(drawStart.clientY, event.clientY),
      });
      setBlockDraft({
        graphId,
        positionX: topLeft.x,
        positionY: topLeft.y,
        width: Math.max(120, bottomRight.x - topLeft.x),
        height: Math.max(80, bottomRight.y - topLeft.y),
      });
      setDrawingBlock(false);
    },
    [drawStart, graphId, rf]
  );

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
        selectionMode={selectionMode}
        selectedCount={selectedIds.size}
        onToggleSelectionMode={() => {
          setSelectionMode((active) => !active);
          setDrawingBlock(false);
          setDrawStart(null);
          setDrawCurrent(null);
        }}
        drawingBlock={drawingBlock}
        onToggleDrawingBlock={() => {
          setDrawingBlock((active) => !active);
          setSelectionMode(false);
          clearSelection();
        }}
        onAddNode={() => setAddNodeOpen(true)}
        onAddRelation={() => setRelationDialog({})}
      />

      <div className="relative min-h-0 flex-1 border border-accent/60">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onNodeClick={onNodeClick}
          onSelectionChange={onSelectionChange}
          onNodeDoubleClick={onNodeDoubleClick}
          onNodeDragStop={onNodeDragStop}
          onEdgeClick={onEdgeClick}
          onEdgeMouseEnter={onEdgeMouseEnter}
          onEdgeMouseLeave={onEdgeMouseLeave}
          onPaneClick={onPaneClick}
          nodeTypes={nodeTypes}
          selectionOnDrag={selectionMode}
          selectionMode={SelectionMode.Partial}
          multiSelectionKeyCode="Shift"
          panOnDrag={selectionMode ? SELECTION_PAN_BUTTONS : true}
          fitView
          fitViewOptions={FIT_VIEW_OPTIONS}
          minZoom={0.2}
          maxZoom={2}
          proOptions={PRO_OPTIONS}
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

        {dbNodes.length === 0 && !drawingBlock && (
          <div className="pointer-events-none absolute inset-0 z-[4] flex items-center justify-center">
            <EmptyState icon={Share2} title={copy.emptyTitle} description={copy.emptyDescription} />
          </div>
        )}

        {drawingBlock && (
          <div
            className="absolute inset-0 z-20 cursor-crosshair touch-none"
            onPointerDown={onDrawPointerDown}
            onPointerMove={onDrawPointerMove}
            onPointerUp={onDrawPointerUp}
            aria-label={copy.drawArea}
          >
            <div className="pointer-events-none absolute left-1/2 top-3 -translate-x-1/2 rounded-md border border-border bg-surface/95 px-3 py-1.5 text-xs font-medium text-text shadow-lg">
              {copy.drawHelp}
            </div>
            {drawStart && drawCurrent && (
              <div
                className="pointer-events-none absolute rounded-lg border-2 border-dashed border-accent bg-accent-soft/40"
                style={{
                  left: Math.min(drawStart.localX, drawCurrent.localX),
                  top: Math.min(drawStart.localY, drawCurrent.localY),
                  width: Math.abs(drawCurrent.localX - drawStart.localX),
                  height: Math.abs(drawCurrent.localY - drawStart.localY),
                }}
              />
            )}
          </div>
        )}

        {loading && <GraphLoader overlay label={loading.label} progress={loading.progress} />}

        <div className="pointer-events-auto absolute left-4 top-4 z-[5] hidden rounded-xl border border-accent/70 bg-surface/90 p-2.5 shadow-lg backdrop-blur md:block">
          <button
            type="button"
            onClick={() => setLegendCollapsed((collapsed) => !collapsed)}
            aria-expanded={!legendCollapsed}
            className="flex w-full items-center gap-2 text-left text-xs font-semibold text-text"
          >
            <Network size={14} className="text-accent" aria-hidden="true" />
            <span>{copy.relationshipMap}</span>
            {legendCollapsed ? (
              <ChevronDown size={14} className="ml-auto text-text-faint" aria-hidden="true" />
            ) : (
              <ChevronUp size={14} className="ml-auto text-text-faint" aria-hidden="true" />
            )}
          </button>
          {!legendCollapsed && (
            <>
              <p className="mt-1 text-[11px] text-text-faint">
                {dbNodes.length} {copy.nodes} · {dbRelations.length} {copy.relations}
                {selectedNode
                  ? ` · ${panelRelations.length} ${copy.linksFor} ${selectedNode.label}`
                  : ` · ${copy.selectContext}`}
              </p>
              <div className="mt-2 space-y-1 border-t border-border/70 pt-2">
                {REL_FAMILIES.map((f) => (
                  <div key={f.id} className="flex items-center gap-2 text-[11px] text-text-muted">
                    <span
                      className="h-0.5 w-5 flex-shrink-0 rounded-full"
                      style={{ background: f.color }}
                      aria-hidden="true"
                    />
                    {labelFor(graphViewLabels, locale, f.id)}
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
                  {copy.indirect}
                </div>
              </div>
            </>
          )}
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
              onClose={clearSelection}
              onSelectNode={selectOnlyNode}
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
              onClose={clearSelection}
              onSelectNode={selectOnlyNode}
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
        title={copy.newNode}
        className="max-w-md"
      >
        <NodeForm graphId={graphId} onDone={() => setAddNodeOpen(false)} />
      </Dialog>

      <Dialog
        open={!!blockDraft}
        onClose={() => setBlockDraft(null)}
        title={copy.newBlock}
        description={copy.blockDescription}
        className="max-w-md"
      >
        {blockDraft && <GraphBlockForm draft={blockDraft} onDone={() => setBlockDraft(null)} />}
      </Dialog>

      <Dialog
        open={!!relationDialog}
        onClose={() => setRelationDialog(null)}
        title={copy.newRelation}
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
        title={copy.deleteNode}
        description={copy.deleteNodeDescription}
        onConfirm={async () => {
          if (!deleteNodeId) return;
          const res = await deleteNode(deleteNodeId);
          if (res.ok) {
            toast(copy.nodeDeleted);
            clearSelection();
            router.refresh();
          } else {
            toast(res.error, "error");
          }
        }}
      />

      <ConfirmDialog
        open={!!deleteEdgeId}
        onClose={() => setDeleteEdgeId(null)}
        title={copy.deleteRelation}
        description={copy.deleteRelationDescription}
        onConfirm={async () => {
          if (!deleteEdgeId) return;
          const res = await deleteRelation(deleteEdgeId);
          if (res.ok) {
            toast(copy.relationDeleted);
            router.refresh();
          } else {
            toast(res.error, "error");
          }
        }}
      />
    </div>
  );
}
