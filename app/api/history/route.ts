import { NextRequest, NextResponse } from "next/server";
import { getHistory, normalizeMarketSymbol, type HistoryRange } from "@/lib/quotes";

export const dynamic = "force-dynamic";

const RANGES: HistoryRange[] = ["1mo", "6mo", "1y", "5y", "max"];

/** GET /api/history?symbol=AIR.PA&range=1y — historique de cours pour les graphiques. */
export async function GET(request: NextRequest) {
  const rawSymbol = request.nextUrl.searchParams.get("symbol") ?? "";
  const symbol = normalizeMarketSymbol(rawSymbol);
  const rangeParam = request.nextUrl.searchParams.get("range") ?? "1y";
  if (!rawSymbol.trim()) {
    return NextResponse.json({ error: "Paramètre symbol requis." }, { status: 400 });
  }
  if (!symbol) {
    return NextResponse.json({ error: "Symbole invalide." }, { status: 400 });
  }
  if (!RANGES.includes(rangeParam as HistoryRange)) {
    return NextResponse.json({ error: "Période invalide." }, { status: 400 });
  }
  const range = rangeParam as HistoryRange;
  const history = await getHistory(symbol, range);
  if (!history) {
    return NextResponse.json(
      { history: null, error: "Historique de marché indisponible." },
      { status: 503 }
    );
  }
  return NextResponse.json(
    { history, fetchedAt: new Date().toISOString() },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}
