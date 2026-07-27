import { NextRequest, NextResponse } from "next/server";
import { normalizeTickerQuery, searchTickers } from "@/lib/quotes";

export const dynamic = "force-dynamic";

/** GET /api/ticker-search?q=airbus — recherche de symboles Yahoo Finance. */
export async function GET(request: NextRequest) {
  const rawQuery = request.nextUrl.searchParams.get("q") ?? "";
  if (!rawQuery.trim()) return NextResponse.json({ results: [] });
  const q = normalizeTickerQuery(rawQuery);
  if (!q) {
    return NextResponse.json({ error: "Recherche trop longue ou invalide." }, { status: 400 });
  }
  const results = await searchTickers(q);
  return NextResponse.json({ results }, { headers: { "Cache-Control": "private, max-age=300" } });
}
