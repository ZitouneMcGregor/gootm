-- Catalogue d'entreprises partagé.
-- Company devient un référentiel d'infos générales :
--   userId NULL = entreprise du catalogue commun, userId rempli = privée.
-- La recherche personnelle (statut, conviction, champs Markdown) déménage dans
-- UserCompany, avec des surcharges facultatives des infos générales (custom*).

-- CreateTable
CREATE TABLE "UserCompany" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "status" "CompanyStatus" NOT NULL DEFAULT 'A_DECOUVRIR',
    "conviction" "Conviction" NOT NULL DEFAULT 'NON_DEFINIE',
    "businessOverview" TEXT,
    "productsAndServices" TEXT,
    "mainCustomers" TEXT,
    "mainSuppliers" TEXT,
    "competitors" TEXT,
    "competitiveAdvantage" TEXT,
    "reasonsToFollow" TEXT,
    "openQuestions" TEXT,
    "investmentThesis" TEXT,
    "customName" TEXT,
    "customCountry" TEXT,
    "customSector" TEXT,
    "customWebsite" TEXT,
    "customDescription" TEXT,
    "customPeaEligible" BOOLEAN,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserCompany_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "UserCompany_userId_companyId_key" ON "UserCompany"("userId", "companyId");
CREATE INDEX "UserCompany_companyId_idx" ON "UserCompany"("companyId");

-- AddForeignKey
ALTER TABLE "UserCompany" ADD CONSTRAINT "UserCompany_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "UserCompany" ADD CONSTRAINT "UserCompany_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Backfill : chaque entreprise existante donne une fiche de recherche à son
-- propriétaire actuel (les données personnelles sont copiées, pas perdues).
INSERT INTO "UserCompany" (
    "id", "userId", "companyId", "status", "conviction",
    "businessOverview", "productsAndServices", "mainCustomers", "mainSuppliers",
    "competitors", "competitiveAdvantage", "reasonsToFollow", "openQuestions",
    "investmentThesis", "createdAt", "updatedAt"
)
SELECT
    'uc_' || "id", "userId", "id", "status", "conviction",
    "businessOverview", "productsAndServices", "mainCustomers", "mainSuppliers",
    "competitors", "competitiveAdvantage", "reasonsToFollow", "openQuestions",
    "investmentThesis", "createdAt", "updatedAt"
FROM "Company";

-- Company devient le catalogue : userId nullable, et les entreprises avec un
-- ticker sont promues au catalogue commun (userId NULL). Les autres restent
-- privées pour leur créateur.
ALTER TABLE "Company" ALTER COLUMN "userId" DROP NOT NULL;
UPDATE "Company" SET "userId" = NULL WHERE "ticker" IS NOT NULL AND btrim("ticker") <> '';

-- Les champs de recherche quittent Company (désormais dans UserCompany).
ALTER TABLE "Company" DROP COLUMN "status";
ALTER TABLE "Company" DROP COLUMN "conviction";
ALTER TABLE "Company" DROP COLUMN "businessOverview";
ALTER TABLE "Company" DROP COLUMN "productsAndServices";
ALTER TABLE "Company" DROP COLUMN "mainCustomers";
ALTER TABLE "Company" DROP COLUMN "mainSuppliers";
ALTER TABLE "Company" DROP COLUMN "competitors";
ALTER TABLE "Company" DROP COLUMN "competitiveAdvantage";
ALTER TABLE "Company" DROP COLUMN "reasonsToFollow";
ALTER TABLE "Company" DROP COLUMN "openQuestions";
ALTER TABLE "Company" DROP COLUMN "investmentThesis";
