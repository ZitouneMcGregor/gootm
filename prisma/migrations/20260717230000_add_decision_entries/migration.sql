-- CreateEnum
CREATE TYPE "DecisionAction" AS ENUM ('BUY', 'HOLD', 'SELL', 'REJECT');

-- CreateTable
CREATE TABLE "DecisionEntry" (
    "id" TEXT NOT NULL,
    "action" "DecisionAction" NOT NULL,
    "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "price" DOUBLE PRECISION,
    "conviction" "Conviction" NOT NULL DEFAULT 'NON_DEFINIE',
    "fairValueLow" DOUBLE PRECISION,
    "fairValueHigh" DOUBLE PRECISION,
    "rationale" TEXT NOT NULL,
    "invalidants" TEXT,
    "thesisSnapshot" TEXT,
    "companyId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DecisionEntry_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DecisionEntry_userId_idx" ON "DecisionEntry"("userId");

-- CreateIndex
CREATE INDEX "DecisionEntry_companyId_idx" ON "DecisionEntry"("companyId");

-- CreateIndex
CREATE INDEX "DecisionEntry_userId_companyId_date_idx"
ON "DecisionEntry"("userId", "companyId", "date");

-- AddForeignKey
ALTER TABLE "DecisionEntry"
ADD CONSTRAINT "DecisionEntry_companyId_fkey"
FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DecisionEntry"
ADD CONSTRAINT "DecisionEntry_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AlterTable
ALTER TABLE "PortfolioPosition"
ADD COLUMN "buyFxRateToEur" DOUBLE PRECISION;

-- AlterTable
ALTER TABLE "WatchlistItem"
ADD COLUMN "entryPriceLow" DOUBLE PRECISION,
ADD COLUMN "entryPriceHigh" DOUBLE PRECISION,
ADD COLUMN "catalyst" TEXT,
ADD COLUMN "invalidation" TEXT,
ADD COLUMN "reviewAt" TIMESTAMP(3),
ADD COLUMN "priority" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "Attachment"
ADD COLUMN "companyId" TEXT,
ADD COLUMN "themeId" TEXT;

-- CreateIndex
CREATE INDEX "Attachment_companyId_idx" ON "Attachment"("companyId");

-- CreateIndex
CREATE INDEX "Attachment_themeId_idx" ON "Attachment"("themeId");

-- AddForeignKey
ALTER TABLE "Attachment"
ADD CONSTRAINT "Attachment_companyId_fkey"
FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Attachment"
ADD CONSTRAINT "Attachment_themeId_fkey"
FOREIGN KEY ("themeId") REFERENCES "Theme"("id") ON DELETE SET NULL ON UPDATE CASCADE;
