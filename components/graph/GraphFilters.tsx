"use client";

import * as React from "react";
import {
  Search,
  Focus,
  Maximize,
  Plus,
  SlidersHorizontal,
  Tags,
  Orbit,
  MousePointer2,
  SquareDashed,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Dropdown } from "@/components/ui/Dropdown";
import { NODE_KIND_META, NODE_KINDS, relFamilyOf, GRAPH_VIEWS } from "./graph-meta";
import { RELATION_TYPE_LABELS } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import {
  graphViewLabels,
  labelFor,
  nodeTypeLabels,
  relationTypeLabels,
} from "@/components/i18n/domainLabels";

export function GraphFilters({
  view,
  onViewChange,
  kinds,
  onToggleKind,
  relTypes,
  onToggleRelType,
  focusNeighbors,
  onToggleFocus,
  canFocus,
  search,
  onSearch,
  onFit,
  showEdgeLabels,
  onToggleEdgeLabels,
  onOrganize,
  selectionMode,
  selectedCount,
  onToggleSelectionMode,
  drawingBlock,
  onToggleDrawingBlock,
  onAddNode,
  onAddRelation,
}: {
  view: string;
  onViewChange: (id: string) => void;
  kinds: Set<string>;
  onToggleKind: (k: string) => void;
  relTypes: Set<string>;
  onToggleRelType: (t: string) => void;
  focusNeighbors: boolean;
  onToggleFocus: () => void;
  canFocus: boolean;
  search: string;
  onSearch: (v: string) => void;
  onFit: () => void;
  showEdgeLabels: boolean;
  onToggleEdgeLabels: () => void;
  onOrganize: () => void;
  selectionMode: boolean;
  selectedCount: number;
  onToggleSelectionMode: () => void;
  drawingBlock: boolean;
  onToggleDrawingBlock: () => void;
  onAddNode: () => void;
  onAddRelation: () => void;
}) {
  const { locale } = useLanguage();
  const copy = {
    fr: {
      graphViews: "Vues du graphe",
      display: "Affichage",
      search: "Rechercher un nœud…",
      searchAria: "Rechercher dans le graphe",
      relations: "Relations",
      selection: "Sélection",
      selectionTitle: "Sélectionner plusieurs nœuds par rectangle, puis les déplacer ensemble",
      block: "Bloc",
      blockTitle: "Cliquer puis faire glisser sur le graphe pour dessiner un bloc connectable",
      neighbors: "Voisins",
      neighborsTitle: "Afficher seulement les voisins directs du nœud sélectionné",
      center: "Recentrer",
      centerTitle: "Recentrer le graphe",
      labels: "Libellés",
      labelsTitle: "Afficher les libellés sur toutes les relations",
      organize: "Organiser",
      organizeTitle: "Répartir les nœuds autour de leurs connexions principales",
      node: "Nœud",
      relation: "Relation",
    },
    en: {
      graphViews: "Graph views",
      display: "View",
      search: "Search nodes…",
      searchAria: "Search within graph",
      relations: "Relationships",
      selection: "Select",
      selectionTitle: "Select multiple nodes with a rectangle, then move them together",
      block: "Block",
      blockTitle: "Click and drag on the graph to draw a connectable block",
      neighbors: "Neighbors",
      neighborsTitle: "Show only direct neighbors of the selected node",
      center: "Center",
      centerTitle: "Center graph",
      labels: "Labels",
      labelsTitle: "Show labels on all relationships",
      organize: "Organize",
      organizeTitle: "Arrange nodes around their main connections",
      node: "Node",
      relation: "Relationship",
    },
    de: {
      graphViews: "Graphansichten",
      display: "Ansicht",
      search: "Knoten suchen…",
      searchAria: "Im Graph suchen",
      relations: "Beziehungen",
      selection: "Auswahl",
      selectionTitle: "Mehrere Knoten mit einem Rechteck auswählen und gemeinsam verschieben",
      block: "Block",
      blockTitle: "Auf dem Graph klicken und ziehen, um einen verbindbaren Block zu zeichnen",
      neighbors: "Nachbarn",
      neighborsTitle: "Nur direkte Nachbarn des ausgewählten Knotens anzeigen",
      center: "Zentrieren",
      centerTitle: "Graph zentrieren",
      labels: "Beschriftungen",
      labelsTitle: "Beschriftungen aller Beziehungen anzeigen",
      organize: "Anordnen",
      organizeTitle: "Knoten um ihre wichtigsten Verbindungen anordnen",
      node: "Knoten",
      relation: "Beziehung",
    },
  }[locale];
  return (
    <div className="space-y-2 border-b border-border bg-surface/70 px-3 py-2 backdrop-blur">
      {/* Vues prédéfinies (catégories de relations) */}
      <div
        className="flex flex-wrap items-center gap-1.5"
        role="tablist"
        aria-label={copy.graphViews}
      >
        <span className="mr-1 text-[11px] font-medium uppercase tracking-wide text-text-faint">
          {copy.display}
        </span>
        {GRAPH_VIEWS.map((v) => {
          const active = view === v.id;
          return (
            <button
              key={v.id}
              role="tab"
              aria-selected={active}
              onClick={() => onViewChange(v.id)}
              className={cn(
                "flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors duration-150",
                active
                  ? "border-accent/60 bg-accent-soft text-text"
                  : "border-border text-text-muted hover:border-border-strong hover:text-text"
              )}
            >
              {v.color && (
                <span
                  className="h-0.5 w-4 flex-shrink-0 rounded-full"
                  style={{ background: v.color, opacity: active ? 1 : 0.6 }}
                  aria-hidden="true"
                />
              )}
              {labelFor(graphViewLabels, locale, v.id)}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative">
          <Search
            size={14}
            className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-text-faint"
            aria-hidden="true"
          />
          <input
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            placeholder={copy.search}
            aria-label={copy.searchAria}
            className="h-8 w-48 rounded-md border border-border bg-surface-2 pl-8 pr-2 text-sm text-text placeholder:text-text-faint focus:border-accent focus:outline-none"
          />
        </div>

        {/* Filtre par type de nœud */}
        <div className="flex flex-wrap items-center gap-1">
          {NODE_KINDS.map((k) => {
            const active = kinds.has(k);
            const meta = NODE_KIND_META[k];
            return (
              <button
                key={k}
                onClick={() => onToggleKind(k)}
                title={labelFor(nodeTypeLabels, locale, k)}
                className={cn(
                  "flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs transition-colors",
                  active
                    ? "border-border-strong bg-surface-2 text-text"
                    : "border-border bg-transparent text-text-faint opacity-60"
                )}
              >
                <span className="h-2 w-2 rounded-full" style={{ background: meta.color }} />
                {labelFor(nodeTypeLabels, locale, k)}
              </button>
            );
          })}
        </div>

        {/* Filtre par type de relation */}
        <Dropdown
          align="left"
          trigger={
            <Button size="sm" variant="secondary">
              <SlidersHorizontal size={13} /> {copy.relations}
            </Button>
          }
        >
          <div className="max-h-64 w-56 overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            {Object.keys(RELATION_TYPE_LABELS).map((value) => (
              <label
                key={value}
                className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-sm text-text-muted hover:bg-surface-2"
              >
                <input
                  type="checkbox"
                  checked={relTypes.has(value)}
                  onChange={() => onToggleRelType(value)}
                  className="accent-[var(--color-accent)]"
                />
                <span
                  className="h-0.5 w-4 flex-shrink-0 rounded-full"
                  style={{ background: relFamilyOf(value).color }}
                  aria-hidden="true"
                />
                {labelFor(relationTypeLabels, locale, value)}
              </label>
            ))}
          </div>
        </Dropdown>

        <div className="ml-auto flex items-center gap-2">
          <Button
            size="sm"
            variant={selectionMode ? "primary" : "secondary"}
            onClick={onToggleSelectionMode}
            title={copy.selectionTitle}
          >
            <MousePointer2 size={13} /> {copy.selection}
            {selectedCount > 1 ? ` (${selectedCount})` : ""}
          </Button>
          <Button
            size="sm"
            variant={drawingBlock ? "primary" : "secondary"}
            onClick={onToggleDrawingBlock}
            title={copy.blockTitle}
          >
            <SquareDashed size={13} /> {copy.block}
          </Button>
          <Button
            size="sm"
            variant={focusNeighbors ? "primary" : "secondary"}
            onClick={onToggleFocus}
            disabled={!canFocus}
            title={copy.neighborsTitle}
          >
            <Focus size={13} /> {copy.neighbors}
          </Button>
          <Button size="sm" variant="secondary" onClick={onFit} title={copy.centerTitle}>
            <Maximize size={13} /> {copy.center}
          </Button>
          <Button
            size="sm"
            variant={showEdgeLabels ? "primary" : "secondary"}
            onClick={onToggleEdgeLabels}
            title={copy.labelsTitle}
          >
            <Tags size={13} /> {copy.labels}
          </Button>
          <Button size="sm" variant="secondary" onClick={onOrganize} title={copy.organizeTitle}>
            <Orbit size={13} /> {copy.organize}
          </Button>
          <Button size="sm" variant="secondary" onClick={onAddNode}>
            <Plus size={13} /> {copy.node}
          </Button>
          <Button size="sm" variant="primary" onClick={onAddRelation}>
            <Plus size={13} /> {copy.relation}
          </Button>
        </div>
      </div>
    </div>
  );
}
