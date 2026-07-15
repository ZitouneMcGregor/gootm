// scripts/import-data.mjs — réimporte prisma/data-dump.json dans la base courante.
// À lancer APRÈS avoir basculé le provider sur Postgres et appliqué la migration.
// La base cible doit être vide (schéma créé, aucune donnée).

import { PrismaClient } from "@prisma/client";
import { readFileSync } from "node:fs";

const prisma = new PrismaClient();
const d = JSON.parse(readFileSync("prisma/data-dump.json", "utf8"));

// Ordre respectant les clés étrangères.
await prisma.company.createMany({ data: d.companies });
await prisma.theme.createMany({ data: d.themes });
await prisma.tag.createMany({ data: d.tags });
await prisma.graphNode.createMany({ data: d.graphNodes });
if (d.researchGraphs?.length) {
  await prisma.researchGraphNode.deleteMany();
  await prisma.researchGraph.deleteMany();
  await prisma.researchGraph.createMany({ data: d.researchGraphs });
  await prisma.researchGraphNode.createMany({ data: d.researchGraphNodes ?? [] });
} else {
  const defaultGraph = await prisma.researchGraph.upsert({
    where: { id: "default-graph" },
    create: { id: "default-graph", name: "Vue complète", isDefault: true },
    update: {},
  });
  await prisma.researchGraphNode.createMany({
    data: d.graphNodes.map((node) => ({
      graphId: defaultGraph.id,
      nodeId: node.id,
      positionX: node.positionX,
      positionY: node.positionY,
    })),
    skipDuplicates: true,
  });
}

// Notes : la relation many-to-many vers les tags doit être reconnectée à la main.
for (const note of d.notes) {
  const { tags, ...rest } = note;
  await prisma.note.create({
    data: { ...rest, tags: { connect: tags.map((t) => ({ id: t.id })) } },
  });
}

await prisma.source.createMany({ data: d.sources });
await prisma.risk.createMany({ data: d.risks });
await prisma.relation.createMany({ data: d.relations });
await prisma.portfolioPosition.createMany({ data: d.portfolioPositions });
await prisma.watchlistItem.createMany({ data: d.watchlistItems });

const counts = {
  companies: await prisma.company.count(),
  themes: await prisma.theme.count(),
  tags: await prisma.tag.count(),
  graphNodes: await prisma.graphNode.count(),
  researchGraphs: await prisma.researchGraph.count(),
  researchGraphNodes: await prisma.researchGraphNode.count(),
  notes: await prisma.note.count(),
  sources: await prisma.source.count(),
  risks: await prisma.risk.count(),
  relations: await prisma.relation.count(),
  portfolioPositions: await prisma.portfolioPosition.count(),
  watchlistItems: await prisma.watchlistItem.count(),
};
console.log("Import terminé.");
console.table(counts);

await prisma.$disconnect();
