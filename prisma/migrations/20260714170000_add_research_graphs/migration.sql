-- CreateTable
CREATE TABLE "ResearchGraph" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ResearchGraph_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResearchGraphNode" (
    "graphId" TEXT NOT NULL,
    "nodeId" TEXT NOT NULL,
    "positionX" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "positionY" DOUBLE PRECISION NOT NULL DEFAULT 0,

    CONSTRAINT "ResearchGraphNode_pkey" PRIMARY KEY ("graphId", "nodeId")
);

-- CreateIndex
CREATE INDEX "ResearchGraph_updatedAt_idx" ON "ResearchGraph"("updatedAt");

-- CreateIndex
CREATE INDEX "ResearchGraphNode_nodeId_idx" ON "ResearchGraphNode"("nodeId");

-- AddForeignKey
ALTER TABLE "ResearchGraphNode" ADD CONSTRAINT "ResearchGraphNode_graphId_fkey" FOREIGN KEY ("graphId") REFERENCES "ResearchGraph"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResearchGraphNode" ADD CONSTRAINT "ResearchGraphNode_nodeId_fkey" FOREIGN KEY ("nodeId") REFERENCES "GraphNode"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Preserve the existing complete graph and its current layout.
INSERT INTO "ResearchGraph" ("id", "name", "isDefault", "createdAt", "updatedAt")
VALUES ('default-graph', 'Vue complète', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

INSERT INTO "ResearchGraphNode" ("graphId", "nodeId", "positionX", "positionY")
SELECT 'default-graph', "id", "positionX", "positionY" FROM "GraphNode";
