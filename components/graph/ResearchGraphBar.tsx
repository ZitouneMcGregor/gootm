"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { FolderKanban, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { createResearchGraph, deleteResearchGraph, updateResearchGraph } from "@/app/actions/graph";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Input } from "@/components/ui/Input";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { useToast } from "@/components/ui/Toast";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { labelFor, nodeTypeLabels } from "@/components/i18n/domainLabels";

interface GraphSummary {
  id: string;
  name: string;
  isDefault: boolean;
  nodeCount: number;
}

interface CatalogNode {
  id: string;
  label: string;
  type: string;
}

export function ResearchGraphBar({
  graphs,
  activeGraph,
  catalogNodes,
  includedNodeIds,
}: {
  graphs: GraphSummary[];
  activeGraph: GraphSummary;
  catalogNodes: CatalogNode[];
  includedNodeIds: string[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const { locale } = useLanguage();
  const copy = {
    fr: {
      researchGraph: "Graphe de recherche",
      choose: "Choisir un graphe de recherche",
      node: "nœud",
      nodes: "nœuds",
      allData: "Toutes les données",
      manage: "Gérer",
      deleteGraph: "Supprimer ce graphe",
      newGraph: "Nouveau graphe",
      newResearchGraph: "Nouveau graphe de recherche",
      manageGraph: "Gérer le graphe",
      description: "Recherche et sélectionne uniquement les entités utiles à cette analyse.",
      name: "Nom",
      example: "Ex. Semi-conducteurs européens",
      content: "Contenu",
      selected: "sélectionné(s)",
      search: "Rechercher une entreprise, un thème, un secteur…",
      results: "résultat(s)",
      selectResults: "Sélectionner les résultats",
      deselectResults: "Désélectionner les résultats",
      noResults: "Aucun résultat.",
      cancel: "Annuler",
      create: "Créer le graphe",
      save: "Enregistrer",
      nameRequired: "Donne un nom au graphe.",
      created: "Graphe créé.",
      updated: "Graphe mis à jour.",
      deleteTitle: "Supprimer ce graphe ?",
      deleteDescription:
        "Les entreprises, les thèmes et leurs relations resteront disponibles ailleurs.",
      deleted: "Graphe supprimé.",
    },
    en: {
      researchGraph: "Research graph",
      choose: "Choose a research graph",
      node: "node",
      nodes: "nodes",
      allData: "All data",
      manage: "Manage",
      deleteGraph: "Delete this graph",
      newGraph: "New graph",
      newResearchGraph: "New research graph",
      manageGraph: "Manage graph",
      description: "Search and select only the entities useful for this analysis.",
      name: "Name",
      example: "E.g. European semiconductors",
      content: "Content",
      selected: "selected",
      search: "Search for a company, theme, or sector…",
      results: "result(s)",
      selectResults: "Select results",
      deselectResults: "Deselect results",
      noResults: "No results.",
      cancel: "Cancel",
      create: "Create graph",
      save: "Save",
      nameRequired: "Give the graph a name.",
      created: "Graph created.",
      updated: "Graph updated.",
      deleteTitle: "Delete this graph?",
      deleteDescription:
        "Companies, themes, and their relationships will remain available elsewhere.",
      deleted: "Graph deleted.",
    },
    de: {
      researchGraph: "Recherchegraph",
      choose: "Recherchegraph auswählen",
      node: "Knoten",
      nodes: "Knoten",
      allData: "Alle Daten",
      manage: "Verwalten",
      deleteGraph: "Diesen Graph löschen",
      newGraph: "Neuer Graph",
      newResearchGraph: "Neuer Recherchegraph",
      manageGraph: "Graph verwalten",
      description: "Suche und wähle nur die für diese Analyse relevanten Entitäten aus.",
      name: "Name",
      example: "Z. B. Europäische Halbleiter",
      content: "Inhalt",
      selected: "ausgewählt",
      search: "Unternehmen, Thema oder Sektor suchen…",
      results: "Ergebnis(se)",
      selectResults: "Ergebnisse auswählen",
      deselectResults: "Auswahl der Ergebnisse aufheben",
      noResults: "Keine Ergebnisse.",
      cancel: "Abbrechen",
      create: "Graph erstellen",
      save: "Speichern",
      nameRequired: "Gib dem Graph einen Namen.",
      created: "Graph erstellt.",
      updated: "Graph aktualisiert.",
      deleteTitle: "Diesen Graph löschen?",
      deleteDescription:
        "Unternehmen, Themen und ihre Beziehungen bleiben an anderer Stelle verfügbar.",
      deleted: "Graph gelöscht.",
    },
  }[locale];
  const [pending, startTransition] = React.useTransition();
  const [editorMode, setEditorMode] = React.useState<"create" | "manage" | null>(null);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [name, setName] = React.useState("");
  const [query, setQuery] = React.useState("");
  const [selected, setSelected] = React.useState<Set<string>>(new Set());

  const filteredNodes = React.useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase(locale);
    if (!normalized) return catalogNodes;
    return catalogNodes.filter((node) => {
      const typeLabel = labelFor(nodeTypeLabels, locale, node.type);
      return `${node.label} ${typeLabel}`.toLocaleLowerCase(locale).includes(normalized);
    });
  }, [catalogNodes, locale, query]);

  function openCreate() {
    setName("");
    setQuery("");
    setSelected(new Set());
    setEditorMode("create");
  }

  function openManage() {
    setName(activeGraph.name);
    setQuery("");
    setSelected(new Set(includedNodeIds));
    setEditorMode("manage");
  }

  function toggleNode(id: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleFiltered() {
    setSelected((current) => {
      const next = new Set(current);
      const allSelected = filteredNodes.every((node) => next.has(node.id));
      for (const node of filteredNodes) {
        if (allSelected) next.delete(node.id);
        else next.add(node.id);
      }
      return next;
    });
  }

  function save() {
    const trimmedName = name.trim();
    if (!trimmedName) {
      toast(copy.nameRequired, "error");
      return;
    }
    startTransition(async () => {
      const nodeIds = [...selected];
      if (editorMode === "create") {
        const result = await createResearchGraph({ name: trimmedName, nodeIds });
        if (!result.ok) return toast(result.error, "error");
        setEditorMode(null);
        toast(copy.created);
        router.push(`/graph?graph=${encodeURIComponent(result.data.id)}`);
      } else if (editorMode === "manage") {
        const result = await updateResearchGraph({
          id: activeGraph.id,
          name: trimmedName,
          nodeIds,
        });
        if (!result.ok) return toast(result.error, "error");
        setEditorMode(null);
        toast(copy.updated);
        router.refresh();
      }
    });
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-2 border-b border-border bg-surface px-3 py-2">
        <div className="flex items-center gap-2 text-sm font-medium text-text">
          <FolderKanban size={16} className="text-accent" aria-hidden="true" />
          <span className="hidden md:inline">{copy.researchGraph}</span>
        </div>
        <div className="relative min-w-52 max-w-sm flex-1">
          <select
            value={activeGraph.id}
            onChange={(event) =>
              router.push(`/graph?graph=${encodeURIComponent(event.target.value)}`)
            }
            aria-label={copy.choose}
            className="h-9 w-full appearance-none rounded-md border border-border bg-surface-2 px-3 pr-8 text-sm font-medium text-text focus:border-accent focus:outline-none"
          >
            {graphs.map((graph) => (
              <option key={graph.id} value={graph.id}>
                {graph.isDefault ? copy.allData : graph.name} · {graph.nodeCount}{" "}
                {graph.nodeCount === 1 ? copy.node : copy.nodes}
              </option>
            ))}
          </select>
        </div>
        {activeGraph.isDefault ? (
          <span className="text-xs text-text-faint">{copy.allData}</span>
        ) : (
          <>
            <Button size="sm" variant="secondary" onClick={openManage}>
              <Pencil size={13} /> {copy.manage}
            </Button>
            <Button
              size="icon"
              variant="ghost"
              onClick={() => setDeleteOpen(true)}
              aria-label={copy.deleteGraph}
              title={copy.deleteGraph}
            >
              <Trash2 size={14} />
            </Button>
          </>
        )}
        <Button size="sm" variant="primary" onClick={openCreate}>
          <Plus size={13} /> {copy.newGraph}
        </Button>
      </div>

      <Dialog
        open={editorMode !== null}
        onClose={() => setEditorMode(null)}
        title={editorMode === "create" ? copy.newResearchGraph : copy.manageGraph}
        description={copy.description}
        className="max-w-xl"
      >
        <div className="space-y-4">
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-text">{copy.name}</span>
            <Input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder={copy.example}
              autoFocus
            />
          </label>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-medium text-text">{copy.content}</span>
              <span className="text-xs text-text-faint">
                {selected.size} {copy.selected}
              </span>
            </div>
            <div className="relative">
              <Search
                size={14}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-faint"
                aria-hidden="true"
              />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={copy.search}
                className="pl-8"
              />
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-text-faint">
                {filteredNodes.length} {copy.results}
              </span>
              <button
                type="button"
                onClick={toggleFiltered}
                className="text-accent hover:underline"
              >
                {filteredNodes.length > 0 && filteredNodes.every((node) => selected.has(node.id))
                  ? copy.deselectResults
                  : copy.selectResults}
              </button>
            </div>
            <div className="max-h-72 space-y-1 overflow-y-auto rounded-md border border-border bg-bg p-1.5">
              {filteredNodes.length === 0 ? (
                <p className="px-3 py-8 text-center text-sm text-text-faint">{copy.noResults}</p>
              ) : (
                filteredNodes.map((node) => {
                  const checked = selected.has(node.id);
                  return (
                    <label
                      key={node.id}
                      className={cn(
                        "flex cursor-pointer items-center gap-3 rounded-md border px-3 py-2 transition-colors",
                        checked
                          ? "border-accent/40 bg-accent-soft"
                          : "border-transparent hover:bg-surface-2"
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleNode(node.id)}
                        className="accent-[var(--color-accent)]"
                      />
                      <span className="min-w-0 flex-1 truncate text-sm font-medium text-text">
                        {node.label}
                      </span>
                      <span className="text-[10px] uppercase tracking-wide text-text-faint">
                        {labelFor(nodeTypeLabels, locale, node.type)}
                      </span>
                    </label>
                  );
                })
              )}
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setEditorMode(null)} disabled={pending}>
              {copy.cancel}
            </Button>
            <Button variant="primary" onClick={save} disabled={pending}>
              {pending ? "…" : editorMode === "create" ? copy.create : copy.save}
            </Button>
          </div>
        </div>
      </Dialog>

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title={copy.deleteTitle}
        description={copy.deleteDescription}
        onConfirm={async () => {
          const result = await deleteResearchGraph(activeGraph.id);
          if (!result.ok) return toast(result.error, "error");
          toast(copy.deleted);
          router.push(`/graph?graph=${encodeURIComponent(result.data.id)}`);
        }}
      />
    </>
  );
}
