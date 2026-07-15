// scripts/dump-data.mjs — exporte toutes les données de la base courante vers un
// fichier JSON, en vue d'une migration vers une autre base (Neon/Postgres).
// À lancer AVANT le changement de provider, tant que la base SQLite est active.

import { PrismaClient } from "@prisma/client";
import { writeFileSync } from "node:fs";

const prisma = new PrismaClient();

const data = {
  companies: await prisma.company.findMany(),
  themes: await prisma.theme.findMany(),
  tags: await prisma.tag.findMany(),
  graphNodes: await prisma.graphNode.findMany(),
  researchGraphs: await prisma.researchGraph.findMany(),
  researchGraphNodes: await prisma.researchGraphNode.findMany(),
  // On garde le lien note ↔ tags (relation implicite many-to-many).
  notes: await prisma.note.findMany({ include: { tags: { select: { id: true } } } }),
  sources: await prisma.source.findMany(),
  risks: await prisma.risk.findMany(),
  relations: await prisma.relation.findMany(),
  portfolioPositions: await prisma.portfolioPosition.findMany(),
  watchlistItems: await prisma.watchlistItem.findMany(),
};

writeFileSync("prisma/data-dump.json", JSON.stringify(data, null, 2));

const counts = Object.fromEntries(Object.entries(data).map(([k, v]) => [k, v.length]));
console.log("Dump écrit dans prisma/data-dump.json");
console.table(counts);

await prisma.$disconnect();
