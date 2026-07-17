-- Snapshot public, non répertorié et révocable d'un graphe de recherche.
CREATE TABLE "GraphPublication" (
    "id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "snapshot" JSONB NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "version" INTEGER NOT NULL DEFAULT 1,
    "userId" TEXT NOT NULL,
    "graphId" TEXT NOT NULL,
    "publishedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GraphPublication_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "GraphPublication_token_key" ON "GraphPublication"("token");
CREATE UNIQUE INDEX "GraphPublication_userId_graphId_key" ON "GraphPublication"("userId", "graphId");
CREATE INDEX "GraphPublication_userId_idx" ON "GraphPublication"("userId");
CREATE INDEX "GraphPublication_graphId_idx" ON "GraphPublication"("graphId");

ALTER TABLE "GraphPublication"
ADD CONSTRAINT "GraphPublication_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "GraphPublication"
ADD CONSTRAINT "GraphPublication_graphId_fkey"
FOREIGN KEY ("graphId") REFERENCES "ResearchGraph"("id") ON DELETE CASCADE ON UPDATE CASCADE;
