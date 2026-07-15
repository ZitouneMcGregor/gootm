"use client";

import * as React from "react";
import { Search, Focus, Maximize, Plus, SlidersHorizontal, Tags, Orbit } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Dropdown } from "@/components/ui/Dropdown";
import { NODE_KIND_META, NODE_KINDS, relFamilyOf, GRAPH_VIEWS } from "./graph-meta";
import { NODE_TYPE_LABELS, RELATION_TYPE_LABELS } from "@/lib/labels";
import { cn } from "@/lib/utils";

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
  onAddNode: () => void;
  onAddRelation: () => void;
}) {
  return (
    <div className="space-y-2 border-b border-border bg-surface/70 px-3 py-2 backdrop-blur">
      {/* Vues prédéfinies (catégories de relations) */}
      <div
        className="flex flex-wrap items-center gap-1.5"
        role="tablist"
        aria-label="Vues du graphe"
      >
        <span className="mr-1 text-[11px] font-medium uppercase tracking-wide text-text-faint">
          Affichage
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
              {v.label}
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
            placeholder="Rechercher un nœud…"
            aria-label="Rechercher dans le graphe"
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
                title={NODE_TYPE_LABELS[k]}
                className={cn(
                  "flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs transition-colors",
                  active
                    ? "border-border-strong bg-surface-2 text-text"
                    : "border-border bg-transparent text-text-faint opacity-60"
                )}
              >
                <span className="h-2 w-2 rounded-full" style={{ background: meta.color }} />
                {NODE_TYPE_LABELS[k]}
              </button>
            );
          })}
        </div>

        {/* Filtre par type de relation */}
        <Dropdown
          align="left"
          trigger={
            <Button size="sm" variant="secondary">
              <SlidersHorizontal size={13} /> Relations
            </Button>
          }
        >
          <div className="max-h-64 w-56 overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            {Object.entries(RELATION_TYPE_LABELS).map(([value, label]) => (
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
                {label}
              </label>
            ))}
          </div>
        </Dropdown>

        <div className="ml-auto flex items-center gap-2">
          <Button
            size="sm"
            variant={focusNeighbors ? "primary" : "secondary"}
            onClick={onToggleFocus}
            disabled={!canFocus}
            title="Afficher seulement les voisins directs du nœud sélectionné"
          >
            <Focus size={13} /> Voisins
          </Button>
          <Button size="sm" variant="secondary" onClick={onFit} title="Recentrer le graphe">
            <Maximize size={13} /> Recentrer
          </Button>
          <Button
            size="sm"
            variant={showEdgeLabels ? "primary" : "secondary"}
            onClick={onToggleEdgeLabels}
            title="Afficher les libellés sur toutes les relations"
          >
            <Tags size={13} /> Libellés
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={onOrganize}
            title="Répartir les nœuds autour de leurs connexions principales"
          >
            <Orbit size={13} /> Organiser
          </Button>
          <Button size="sm" variant="secondary" onClick={onAddNode}>
            <Plus size={13} /> Nœud
          </Button>
          <Button size="sm" variant="primary" onClick={onAddRelation}>
            <Plus size={13} /> Relation
          </Button>
        </div>
      </div>
    </div>
  );
}
