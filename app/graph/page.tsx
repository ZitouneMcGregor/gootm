import { Suspense } from "react";
import { ReactFlowProvider } from "@xyflow/react";
import { getGraphCatalogNodes, getGraphData, getResearchGraphs } from "@/lib/queries";
import { GraphCanvas } from "@/components/graph/GraphCanvas";
import { ResearchGraphBar } from "@/components/graph/ResearchGraphBar";

export const dynamic = "force-dynamic";

export default async function GraphPage({
  searchParams,
}: {
  searchParams: Promise<{ graph?: string | string[] }>;
}) {
  const params = await searchParams;
  const requestedGraphId = typeof params.graph === "string" ? params.graph : undefined;
  const [graphData, graphs, catalogNodes] = await Promise.all([
    getGraphData(requestedGraphId),
    getResearchGraphs(),
    getGraphCatalogNodes(),
  ]);
  const { graph, nodes, relations } = graphData;

  if (!graph) {
    return <div className="p-6 text-sm text-text-faint">Aucun graphe disponible.</div>;
  }

  const graphSummaries = graphs.map((item) => ({
    id: item.id,
    name: item.name,
    isDefault: item.isDefault,
    nodeCount: item._count.nodes,
  }));
  const activeGraph =
    graphSummaries.find((item) => item.id === graph.id) ??
    ({
      id: graph.id,
      name: graph.name,
      isDefault: graph.isDefault,
      nodeCount: nodes.length,
    } as const);
  const nodeOptions = nodes
    .map((node) => ({ id: node.id, label: node.label, type: node.type }))
    .sort((a, b) => a.label.localeCompare(b.label, "fr"));

  return (
    <div className="flex h-full flex-col">
      <ResearchGraphBar
        graphs={graphSummaries}
        activeGraph={activeGraph}
        catalogNodes={catalogNodes}
        includedNodeIds={nodes.map((node) => node.id)}
      />
      <div className="min-h-0 flex-1">
        <Suspense
          fallback={<div className="p-6 text-sm text-text-faint">Chargement du graphe…</div>}
        >
          <ReactFlowProvider>
            <GraphCanvas
              graphId={graph.id}
              dbNodes={nodes.map((node) => ({
                id: node.id,
                label: node.label,
                type: node.type,
                description: node.description,
                positionX: node.positionX,
                positionY: node.positionY,
                companyId: node.companyId,
                themeId: node.themeId,
                country: node.company?.country ?? null,
                peaEligible: node.company?.peaEligible ?? null,
              }))}
              dbRelations={relations.map((relation) => ({
                id: relation.id,
                type: relation.type,
                strength: relation.strength,
                description: relation.description,
                sourceNodeId: relation.sourceNodeId,
                targetNodeId: relation.targetNodeId,
              }))}
              nodeOptions={nodeOptions}
            />
          </ReactFlowProvider>
        </Suspense>
      </div>
    </div>
  );
}
