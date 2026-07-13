import { Suspense } from "react";
import { ReactFlowProvider } from "@xyflow/react";
import { getGraphData, getNodeOptions } from "@/lib/queries";
import { GraphCanvas } from "@/components/graph/GraphCanvas";

export const dynamic = "force-dynamic";

export default async function GraphPage() {
  const [{ nodes, relations }, nodeOptions] = await Promise.all([getGraphData(), getNodeOptions()]);

  return (
    <div className="h-full">
      <Suspense fallback={<div className="p-6 text-sm text-text-faint">Chargement du graphe…</div>}>
        <ReactFlowProvider>
          <GraphCanvas
            dbNodes={nodes.map((n) => ({
              id: n.id,
              label: n.label,
              type: n.type,
              description: n.description,
              positionX: n.positionX,
              positionY: n.positionY,
              companyId: n.companyId,
              themeId: n.themeId,
              country: n.company?.country ?? null,
              peaEligible: n.company?.peaEligible ?? null,
            }))}
            dbRelations={relations.map((r) => ({
              id: r.id,
              type: r.type,
              strength: r.strength,
              description: r.description,
              sourceNodeId: r.sourceNodeId,
              targetNodeId: r.targetNodeId,
            }))}
            nodeOptions={nodeOptions}
          />
        </ReactFlowProvider>
      </Suspense>
    </div>
  );
}
