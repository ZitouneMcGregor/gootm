// scripts/fix-tickers.mjs — normalise les tickers vers des symboles Yahoo Finance.
//
// Pour chaque entreprise avec un ticker, interroge la recherche Yahoo par nom :
// - si un résultat porte exactement le ticker stocké -> déjà valide, on ne touche pas ;
// - sinon, si un résultat a la même base de symbole ("AIR" ↔ "AIR.PA") -> mise à jour ;
// - sinon, le ticker est laissé tel quel et signalé.
//
// Usage : node scripts/fix-tickers.mjs [--dry-run]

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const dryRun = process.argv.includes("--dry-run");

const HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
  Accept: "application/json",
};

function base(symbol) {
  return symbol.toUpperCase().split(".")[0];
}

async function searchYahoo(query) {
  const url =
    `https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(query)}` +
    `&quotesCount=10&newsCount=0&listsCount=0`;
  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) throw new Error(`Yahoo ${res.status}`);
  const json = await res.json();
  return (json.quotes ?? []).filter((q) => q.symbol);
}

const companies = await prisma.company.findMany({
  where: { ticker: { not: null } },
  select: { id: true, name: true, ticker: true },
});

let updated = 0;
let kept = 0;
let unresolved = 0;

for (const company of companies) {
  const ticker = company.ticker.toUpperCase();
  // Nom sans parenthèses pour la recherche ("Atos (Eviden)" -> "Atos")
  const query = company.name.replace(/\s*\(.*?\)\s*/g, " ").trim();
  try {
    const results = await searchYahoo(query);
    if (results.some((r) => r.symbol.toUpperCase() === ticker)) {
      kept++;
      console.log(`= ${company.name}: ${ticker} (déjà valide)`);
    } else {
      const match = results.find(
        (r) => base(r.symbol) === base(ticker) && r.quoteType === "EQUITY"
      );
      if (match) {
        updated++;
        console.log(`> ${company.name}: ${ticker} -> ${match.symbol}`);
        if (!dryRun) {
          await prisma.company.update({
            where: { id: company.id },
            data: { ticker: match.symbol.toUpperCase() },
          });
        }
      } else {
        unresolved++;
        console.log(`? ${company.name}: ${ticker} (aucune correspondance sûre, inchangé)`);
      }
    }
  } catch (e) {
    unresolved++;
    console.log(`! ${company.name}: ${ticker} (erreur : ${e.message})`);
  }
  await new Promise((r) => setTimeout(r, 400));
}

console.log(
  `\n${updated} mis à jour, ${kept} déjà valides, ${unresolved} non résolus${dryRun ? " (dry-run, rien écrit)" : ""}.`
);
await prisma.$disconnect();
