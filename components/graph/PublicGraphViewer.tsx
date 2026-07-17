"use client";

import * as React from "react";
import {
  Background,
  Controls,
  Handle,
  MarkerType,
  MiniMap,
  Position,
  ReactFlow,
  type Edge,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import { Link2, Network, SquareDashed, X } from "lucide-react";
import type { GraphPublicationSnapshot, PublicGraphPublication } from "@/lib/publication-queries";
import { NODE_KIND_META, relFamilyOf } from "./graph-meta";
import { Logo } from "@/components/shared/Logo";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import {
  labelFor,
  nodeTypeLabels,
  relationStrengthLabels,
  relationTypeLabels,
} from "@/components/i18n/domainLabels";

interface PublicNodeData {
  label: string;
  kind: string;
  description: string | null;
  [key: string]: unknown;
}

interface PublicRelationData {
  type: string;
  strength: string;
  description: string | null;
  [key: string]: unknown;
}

function PublicEntityNode({ data, selected }: NodeProps) {
  const { locale } = useLanguage();
  const node = data as PublicNodeData;
  const meta = NODE_KIND_META[node.kind] ?? NODE_KIND_META.TENDANCE;
  const Icon = meta.icon;

  return (
    <div
      className="flex min-w-[164px] max-w-[230px] items-center gap-2.5 rounded-xl border bg-surface px-3 py-2.5 shadow-sm"
      style={{
        borderColor: selected ? meta.color : "var(--color-border)",
        boxShadow: selected ? `0 0 0 2px ${meta.color}33` : undefined,
      }}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="pointer-events-none !h-2.5 !w-2.5 !border-0"
        style={{ background: meta.color }}
      />
      <span
        className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg"
        style={{ background: `${meta.color}22`, color: meta.color }}
      >
        <Icon size={15} aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <div className="truncate text-sm font-semibold text-text">{node.label}</div>
        <div className="truncate text-[10px] uppercase tracking-wide text-text-faint">
          {labelFor(nodeTypeLabels, locale, node.kind)}
        </div>
      </div>
      <Handle
        type="source"
        position={Position.Right}
        className="pointer-events-none !h-2.5 !w-2.5 !border-0"
        style={{ background: meta.color }}
      />
    </div>
  );
}

function PublicBlockNode({ data, selected }: NodeProps) {
  const block = data as PublicNodeData;
  return (
    <div
      className="h-full w-full overflow-hidden rounded-xl border-2 border-dashed bg-surface/80 shadow-sm"
      style={{ borderColor: selected ? "var(--color-accent)" : "var(--color-border-strong)" }}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="pointer-events-none !h-3 !w-3 !border-2 !border-surface !bg-accent"
      />
      <div className="flex items-center gap-2 border-b border-border bg-surface-2/80 px-3 py-2 text-sm font-semibold text-text">
        <SquareDashed size={15} className="text-text-muted" aria-hidden="true" />
        <span className="truncate">{block.label}</span>
      </div>
      {block.description && (
        <p className="line-clamp-5 px-3 py-2 text-xs leading-relaxed text-text-muted">
          {block.description}
        </p>
      )}
      <Handle
        type="source"
        position={Position.Right}
        className="pointer-events-none !h-3 !w-3 !border-2 !border-surface !bg-accent"
      />
    </div>
  );
}

const nodeTypes = { entity: PublicEntityNode, block: PublicBlockNode };
const fitViewOptions = { padding: 0.28 };
const proOptions = { hideAttribution: true };

function toFlowNodes(snapshot: GraphPublicationSnapshot): Node[] {
  return snapshot.nodes.map((node) => ({
    id: node.id,
    type: node.type === "BLOC" ? "block" : "entity",
    position: { x: node.positionX, y: node.positionY },
    style:
      node.type === "BLOC" ? { width: node.width ?? 280, height: node.height ?? 160 } : undefined,
    data: { label: node.label, kind: node.type, description: node.description },
  }));
}

function toFlowEdges(snapshot: GraphPublicationSnapshot): Edge[] {
  return snapshot.relations.map((relation) => {
    const family = relFamilyOf(relation.type);
    return {
      id: relation.id,
      source: relation.sourceNodeId,
      target: relation.targetNodeId,
      type: "smoothstep",
      markerEnd: {
        type: MarkerType.ArrowClosed,
        width: 12,
        height: 12,
        color: family.color,
      },
      style: {
        stroke: family.color,
        strokeWidth: 1.4,
        strokeDasharray: relation.strength === "INDIRECTE" ? "5 4" : undefined,
      },
      data: {
        type: relation.type,
        strength: relation.strength,
        description: relation.description,
      } satisfies PublicRelationData,
    };
  });
}

export function PublicGraphViewer({ publication }: { publication: PublicGraphPublication }) {
  const { locale } = useLanguage();
  const copy = {
    fr: {
      readOnly: "Lecture seule",
      unlisted: "Partage non répertorié",
      sharedBy: "Partagé par",
      published: "Publié le",
      version: "version",
      nodes: "nœuds",
      relations: "relations",
      select: "Sélectionne un nœud ou une relation pour afficher son contexte.",
      noDescription: "Aucune description publique.",
      empty: "Ce snapshot ne contient aucun nœud.",
    },
    en: {
      readOnly: "Read only",
      unlisted: "Unlisted share",
      sharedBy: "Shared by",
      published: "Published on",
      version: "version",
      nodes: "nodes",
      relations: "relations",
      select: "Select a node or relationship to view its context.",
      noDescription: "No public description.",
      empty: "This snapshot contains no nodes.",
    },
    de: {
      readOnly: "Schreibgeschützt",
      unlisted: "Nicht gelistete Freigabe",
      sharedBy: "Geteilt von",
      published: "Veröffentlicht am",
      version: "Version",
      nodes: "Knoten",
      relations: "Beziehungen",
      select: "Wähle einen Knoten oder eine Beziehung aus, um den Kontext zu sehen.",
      noDescription: "Keine öffentliche Beschreibung.",
      empty: "Dieser Snapshot enthält keine Knoten.",
    },
  }[locale];
  const [selected, setSelected] = React.useState<{ kind: "node" | "relation"; id: string } | null>(
    null
  );

  const baseNodes = React.useMemo(() => toFlowNodes(publication.snapshot), [publication.snapshot]);
  const baseEdges = React.useMemo(() => toFlowEdges(publication.snapshot), [publication.snapshot]);
  const nodes = React.useMemo(
    () =>
      baseNodes.map((node) => ({
        ...node,
        selected: selected?.kind === "node" && selected.id === node.id,
      })),
    [baseNodes, selected]
  );
  const edges = React.useMemo(
    () =>
      baseEdges.map((edge) => ({
        ...edge,
        selected: selected?.kind === "relation" && selected.id === edge.id,
      })),
    [baseEdges, selected]
  );
  const nodeById = React.useMemo(
    () => new Map(publication.snapshot.nodes.map((node) => [node.id, node])),
    [publication.snapshot.nodes]
  );
  const selectedNode =
    selected?.kind === "node"
      ? publication.snapshot.nodes.find((node) => node.id === selected.id)
      : undefined;
  const selectedRelation =
    selected?.kind === "relation"
      ? publication.snapshot.relations.find((relation) => relation.id === selected.id)
      : undefined;
  const publishedDate = new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(
    new Date(publication.publishedAt)
  );

  return (
    <div className="fixed inset-0 z-[100] flex flex-col bg-bg">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-border bg-surface/95 px-4 py-3 shadow-sm backdrop-blur sm:px-6">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span className="flex items-center gap-2 text-sm font-semibold lowercase text-text-muted">
            <Logo size={20} /> Gootm
          </span>
          <span className="h-5 w-px bg-border" aria-hidden="true" />
          <div className="min-w-0">
            <h1 className="truncate text-sm font-semibold text-text sm:text-base">
              {publication.title}
            </h1>
            <p className="truncate text-xs text-text-faint">
              {publication.authorName && `${copy.sharedBy} ${publication.authorName} · `}
              {copy.published} {publishedDate} · {copy.version} {publication.version}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-wide">
          <span className="rounded-full border border-border bg-surface-2 px-2.5 py-1 text-text-faint">
            {copy.unlisted}
          </span>
          <span className="rounded-full border border-accent/40 bg-accent-soft px-2.5 py-1 text-accent">
            {copy.readOnly}
          </span>
        </div>
      </header>

      <div className="relative min-h-0 flex-1">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          nodesDraggable={false}
          nodesConnectable={false}
          elementsSelectable
          deleteKeyCode={null}
          onNodeClick={(_, node) => setSelected({ kind: "node", id: node.id })}
          onEdgeClick={(_, edge) => setSelected({ kind: "relation", id: edge.id })}
          onPaneClick={() => setSelected(null)}
          fitView
          fitViewOptions={fitViewOptions}
          minZoom={0.2}
          maxZoom={2}
          proOptions={proOptions}
          className="bg-bg"
        >
          <Background color="var(--color-border)" gap={22} size={1} />
          <Controls className="!border-border" showInteractive={false} />
          <MiniMap
            pannable
            zoomable
            nodeColor={(node) =>
              NODE_KIND_META[(node.data?.kind as string) ?? "TENDANCE"]?.color ?? "#555"
            }
            maskColor="color-mix(in srgb, var(--color-bg) 70%, transparent)"
            className="!border !border-border !bg-surface"
          />
        </ReactFlow>

        <div className="pointer-events-none absolute left-4 top-4 z-10 rounded-lg border border-border bg-surface/90 px-3 py-2 text-xs text-text-muted shadow-lg backdrop-blur">
          <div className="flex items-center gap-2 font-semibold text-text">
            <Network size={14} className="text-accent" aria-hidden="true" />
            {publication.snapshot.nodes.length} {copy.nodes} ·{" "}
            {publication.snapshot.relations.length} {copy.relations}
          </div>
          {!selected && <p className="mt-1 max-w-xs text-[11px] text-text-faint">{copy.select}</p>}
        </div>

        {publication.snapshot.nodes.length === 0 && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <p className="rounded-lg border border-border bg-surface px-4 py-3 text-sm text-text-muted">
              {copy.empty}
            </p>
          </div>
        )}

        {(selectedNode || selectedRelation) && (
          <aside className="absolute bottom-4 right-4 z-10 w-[min(22rem,calc(100%-2rem))] rounded-xl border border-border-strong bg-surface/95 p-4 shadow-2xl backdrop-blur">
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="absolute right-3 top-3 rounded p-1 text-text-faint hover:bg-surface-2 hover:text-text"
              aria-label="Fermer"
            >
              <X size={15} />
            </button>
            {selectedNode && (
              <>
                <p className="text-[10px] font-medium uppercase tracking-wide text-text-faint">
                  {labelFor(nodeTypeLabels, locale, selectedNode.type)}
                </p>
                <h2 className="mt-1 pr-7 font-semibold text-text">{selectedNode.label}</h2>
                <p className="mt-2 text-sm leading-relaxed text-text-muted">
                  {selectedNode.description || copy.noDescription}
                </p>
              </>
            )}
            {selectedRelation && (
              <>
                <div className="flex items-center gap-2 text-[10px] font-medium uppercase tracking-wide text-text-faint">
                  <Link2 size={12} aria-hidden="true" />
                  {labelFor(relationStrengthLabels, locale, selectedRelation.strength)}
                </div>
                <h2 className="mt-1 pr-7 font-semibold text-text">
                  {nodeById.get(selectedRelation.sourceNodeId)?.label ?? "—"}{" "}
                  <span className="font-normal text-accent">
                    {labelFor(relationTypeLabels, locale, selectedRelation.type)}
                  </span>{" "}
                  {nodeById.get(selectedRelation.targetNodeId)?.label ?? "—"}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-text-muted">
                  {selectedRelation.description || copy.noDescription}
                </p>
              </>
            )}
          </aside>
        )}
      </div>
    </div>
  );
}
