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
import { NODE_TYPE_LABELS } from "@/lib/labels";
import { cn } from "@/lib/utils";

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
  const [pending, startTransition] = React.useTransition();
  const [editorMode, setEditorMode] = React.useState<"create" | "manage" | null>(null);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [name, setName] = React.useState("");
  const [query, setQuery] = React.useState("");
  const [selected, setSelected] = React.useState<Set<string>>(new Set());

  const filteredNodes = React.useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase("fr");
    if (!normalized) return catalogNodes;
    return catalogNodes.filter((node) => {
      const typeLabel = NODE_TYPE_LABELS[node.type] ?? node.type;
      return `${node.label} ${typeLabel}`.toLocaleLowerCase("fr").includes(normalized);
    });
  }, [catalogNodes, query]);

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
      toast("Donne un nom au graphe.", "error");
      return;
    }
    startTransition(async () => {
      const nodeIds = [...selected];
      if (editorMode === "create") {
        const result = await createResearchGraph({ name: trimmedName, nodeIds });
        if (!result.ok) return toast(result.error, "error");
        setEditorMode(null);
        toast("Graphe créé.");
        router.push(`/graph?graph=${encodeURIComponent(result.data.id)}`);
      } else if (editorMode === "manage") {
        const result = await updateResearchGraph({
          id: activeGraph.id,
          name: trimmedName,
          nodeIds,
        });
        if (!result.ok) return toast(result.error, "error");
        setEditorMode(null);
        toast("Graphe mis à jour.");
        router.refresh();
      }
    });
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-2 border-b border-border bg-surface px-3 py-2">
        <div className="flex items-center gap-2 text-sm font-medium text-text">
          <FolderKanban size={16} className="text-accent" aria-hidden="true" />
          <span className="hidden md:inline">Graphe de recherche</span>
        </div>
        <div className="relative min-w-52 max-w-sm flex-1">
          <select
            value={activeGraph.id}
            onChange={(event) =>
              router.push(`/graph?graph=${encodeURIComponent(event.target.value)}`)
            }
            aria-label="Choisir un graphe de recherche"
            className="h-9 w-full appearance-none rounded-md border border-border bg-surface-2 px-3 pr-8 text-sm font-medium text-text focus:border-accent focus:outline-none"
          >
            {graphs.map((graph) => (
              <option key={graph.id} value={graph.id}>
                {graph.name} · {graph.nodeCount} nœud{graph.nodeCount > 1 ? "s" : ""}
              </option>
            ))}
          </select>
        </div>
        {activeGraph.isDefault ? (
          <span className="text-xs text-text-faint">Toutes les données</span>
        ) : (
          <>
            <Button size="sm" variant="secondary" onClick={openManage}>
              <Pencil size={13} /> Gérer
            </Button>
            <Button
              size="icon"
              variant="ghost"
              onClick={() => setDeleteOpen(true)}
              aria-label="Supprimer ce graphe"
              title="Supprimer ce graphe"
            >
              <Trash2 size={14} />
            </Button>
          </>
        )}
        <Button size="sm" variant="primary" onClick={openCreate}>
          <Plus size={13} /> Nouveau graphe
        </Button>
      </div>

      <Dialog
        open={editorMode !== null}
        onClose={() => setEditorMode(null)}
        title={editorMode === "create" ? "Nouveau graphe de recherche" : "Gérer le graphe"}
        description="Recherche et sélectionne uniquement les entités utiles à cette analyse."
        className="max-w-xl"
      >
        <div className="space-y-4">
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-text">Nom</span>
            <Input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Ex. Semi-conducteurs européens"
              autoFocus
            />
          </label>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-medium text-text">Contenu</span>
              <span className="text-xs text-text-faint">
                {selected.size} sélectionné{selected.size > 1 ? "s" : ""}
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
                placeholder="Rechercher une entreprise, un thème, un secteur…"
                className="pl-8"
              />
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-text-faint">{filteredNodes.length} résultat(s)</span>
              <button
                type="button"
                onClick={toggleFiltered}
                className="text-accent hover:underline"
              >
                {filteredNodes.length > 0 && filteredNodes.every((node) => selected.has(node.id))
                  ? "Désélectionner les résultats"
                  : "Sélectionner les résultats"}
              </button>
            </div>
            <div className="max-h-72 space-y-1 overflow-y-auto rounded-md border border-border bg-bg p-1.5">
              {filteredNodes.length === 0 ? (
                <p className="px-3 py-8 text-center text-sm text-text-faint">Aucun résultat.</p>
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
                        {NODE_TYPE_LABELS[node.type] ?? node.type}
                      </span>
                    </label>
                  );
                })
              )}
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setEditorMode(null)} disabled={pending}>
              Annuler
            </Button>
            <Button variant="primary" onClick={save} disabled={pending}>
              {pending ? "…" : editorMode === "create" ? "Créer le graphe" : "Enregistrer"}
            </Button>
          </div>
        </div>
      </Dialog>

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Supprimer ce graphe ?"
        description="Les entreprises, les thèmes et leurs relations resteront disponibles ailleurs."
        onConfirm={async () => {
          const result = await deleteResearchGraph(activeGraph.id);
          if (!result.ok) return toast(result.error, "error");
          toast("Graphe supprimé.");
          router.push(`/graph?graph=${encodeURIComponent(result.data.id)}`);
        }}
      />
    </>
  );
}
