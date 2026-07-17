-- Ajout du modèle User et rattachement de toutes les données à un userId.
-- L'application reste mono-utilisateur pour l'instant : on crée un utilisateur
-- par défaut et on y rattache toutes les lignes existantes (backfill), avant de
-- rendre la colonne userId obligatoire.

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "email" TEXT,
    "name" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- Utilisateur par défaut (mono-utilisateur, cf. lib/auth.ts)
INSERT INTO "User" ("id", "email", "name", "createdAt", "updatedAt")
VALUES ('default-user', 'me@gootm.local', 'Moi', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

-- AddColumn userId (nullable) + backfill + NOT NULL, pour chaque table.
ALTER TABLE "Company" ADD COLUMN "userId" TEXT;
UPDATE "Company" SET "userId" = 'default-user';
ALTER TABLE "Company" ALTER COLUMN "userId" SET NOT NULL;

ALTER TABLE "Theme" ADD COLUMN "userId" TEXT;
UPDATE "Theme" SET "userId" = 'default-user';
ALTER TABLE "Theme" ALTER COLUMN "userId" SET NOT NULL;

ALTER TABLE "Note" ADD COLUMN "userId" TEXT;
UPDATE "Note" SET "userId" = 'default-user';
ALTER TABLE "Note" ALTER COLUMN "userId" SET NOT NULL;

ALTER TABLE "Tag" ADD COLUMN "userId" TEXT;
UPDATE "Tag" SET "userId" = 'default-user';
ALTER TABLE "Tag" ALTER COLUMN "userId" SET NOT NULL;

ALTER TABLE "Source" ADD COLUMN "userId" TEXT;
UPDATE "Source" SET "userId" = 'default-user';
ALTER TABLE "Source" ALTER COLUMN "userId" SET NOT NULL;

ALTER TABLE "Risk" ADD COLUMN "userId" TEXT;
UPDATE "Risk" SET "userId" = 'default-user';
ALTER TABLE "Risk" ALTER COLUMN "userId" SET NOT NULL;

ALTER TABLE "GraphNode" ADD COLUMN "userId" TEXT;
UPDATE "GraphNode" SET "userId" = 'default-user';
ALTER TABLE "GraphNode" ALTER COLUMN "userId" SET NOT NULL;

ALTER TABLE "ResearchGraph" ADD COLUMN "userId" TEXT;
UPDATE "ResearchGraph" SET "userId" = 'default-user';
ALTER TABLE "ResearchGraph" ALTER COLUMN "userId" SET NOT NULL;

ALTER TABLE "Relation" ADD COLUMN "userId" TEXT;
UPDATE "Relation" SET "userId" = 'default-user';
ALTER TABLE "Relation" ALTER COLUMN "userId" SET NOT NULL;

ALTER TABLE "PortfolioPosition" ADD COLUMN "userId" TEXT;
UPDATE "PortfolioPosition" SET "userId" = 'default-user';
ALTER TABLE "PortfolioPosition" ALTER COLUMN "userId" SET NOT NULL;

ALTER TABLE "WatchlistItem" ADD COLUMN "userId" TEXT;
UPDATE "WatchlistItem" SET "userId" = 'default-user';
ALTER TABLE "WatchlistItem" ALTER COLUMN "userId" SET NOT NULL;

-- DropIndex : unicités globales remplacées par des unicités par utilisateur.
DROP INDEX "Tag_name_key";
DROP INDEX "Theme_slug_key";
DROP INDEX "WatchlistItem_symbol_key";

-- CreateIndex : nouvelles unicités composites (userId + …).
CREATE UNIQUE INDEX "Theme_userId_slug_key" ON "Theme"("userId", "slug");
CREATE UNIQUE INDEX "Tag_userId_name_key" ON "Tag"("userId", "name");
CREATE UNIQUE INDEX "WatchlistItem_userId_symbol_key" ON "WatchlistItem"("userId", "symbol");

-- CreateIndex : index sur userId.
CREATE INDEX "Company_userId_idx" ON "Company"("userId");
CREATE INDEX "Theme_userId_idx" ON "Theme"("userId");
CREATE INDEX "Note_userId_idx" ON "Note"("userId");
CREATE INDEX "Tag_userId_idx" ON "Tag"("userId");
CREATE INDEX "Source_userId_idx" ON "Source"("userId");
CREATE INDEX "Risk_userId_idx" ON "Risk"("userId");
CREATE INDEX "GraphNode_userId_idx" ON "GraphNode"("userId");
CREATE INDEX "ResearchGraph_userId_idx" ON "ResearchGraph"("userId");
CREATE INDEX "Relation_userId_idx" ON "Relation"("userId");
CREATE INDEX "PortfolioPosition_userId_idx" ON "PortfolioPosition"("userId");
CREATE INDEX "WatchlistItem_userId_idx" ON "WatchlistItem"("userId");

-- AddForeignKey vers User.
ALTER TABLE "Company" ADD CONSTRAINT "Company_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Theme" ADD CONSTRAINT "Theme_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Note" ADD CONSTRAINT "Note_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Tag" ADD CONSTRAINT "Tag_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Source" ADD CONSTRAINT "Source_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Risk" ADD CONSTRAINT "Risk_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "GraphNode" ADD CONSTRAINT "GraphNode_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ResearchGraph" ADD CONSTRAINT "ResearchGraph_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Relation" ADD CONSTRAINT "Relation_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PortfolioPosition" ADD CONSTRAINT "PortfolioPosition_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "WatchlistItem" ADD CONSTRAINT "WatchlistItem_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
