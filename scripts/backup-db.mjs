// Crée une sauvegarde datée (export JSON complet) dans backups/.
// Fonctionne quelle que soit la base (SQLite locale ou Postgres/Neon hébergé).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PrismaClient } from "@prisma/client";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const prisma = new PrismaClient();

const data = {
  users: await prisma.user.findMany(),
  companies: await prisma.company.findMany(),
  companyResearch: await prisma.userCompany.findMany(),
  themes: await prisma.theme.findMany(),
  noteFolders: await prisma.noteFolder.findMany(),
  attachments: await prisma.attachment.findMany(),
  tags: await prisma.tag.findMany(),
  graphNodes: await prisma.graphNode.findMany(),
  researchGraphs: await prisma.researchGraph.findMany(),
  researchGraphNodes: await prisma.researchGraphNode.findMany(),
  graphPublications: await prisma.graphPublication.findMany(),
  notes: await prisma.note.findMany({ include: { tags: { select: { id: true } } } }),
  sources: await prisma.source.findMany(),
  risks: await prisma.risk.findMany(),
  relations: await prisma.relation.findMany(),
  portfolioPositions: await prisma.portfolioPosition.findMany(),
  watchlistItems: await prisma.watchlistItem.findMany(),
  decisions: await prisma.decisionEntry.findMany(),
};

const backupsDir = path.join(root, "backups");
fs.mkdirSync(backupsDir, { recursive: true });

const stamp = new Date().toISOString().replace(/[:T]/g, "-").replace(/\..+$/, "");
const dest = path.join(backupsDir, `gootm-${stamp}.json`);
fs.writeFileSync(
  dest,
  JSON.stringify({ exportedAt: new Date().toISOString(), app: "gootm", version: 5, data }, null, 2)
);

console.log(`Sauvegarde créée : ${dest}`);
await prisma.$disconnect();
