import { NextRequest, NextResponse } from "next/server";
import { getHistory, type HistoryRange } from "@/lib/quotes";

export const dynamic = "force-dynamic";

const RANGES: HistoryRange[] = ["1mo", "6mo", "1y", "5y", "max"];

/** GET /api/history?symbol=AIR.PA&range=1y — historique de cours pour les graphiques. */
export async function GET(request: NextRequest) {
  const symbol = request.nextUrl.searchParams.get("symbol")?.trim();
  const rangeParam = request.nextUrl.searchParams.get("range") ?? "1y";
  if (!symbol) {
    return NextResponse.json({ error: "Paramètre symbol requis" }, { status: 400 });
  }
  const range = (RANGES.includes(rangeParam as HistoryRange) ? rangeParam : "1y") as HistoryRange;
  const history = await getHistory(symbol, range);
  return NextResponse.json({ history });
}
