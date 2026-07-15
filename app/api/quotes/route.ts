import { NextRequest, NextResponse } from "next/server";
import { getQuotes, getFxRatesToEur } from "@/lib/quotes";

export const dynamic = "force-dynamic";

/**
 * GET /api/quotes?symbols=AIR.PA,NVDA[&convert=EUR]
 * Retourne les cours des symboles demandés et, si `convert=EUR`,
 * les taux de change vers l'euro des devises rencontrées.
 */
export async function GET(request: NextRequest) {
  const symbolsParam = request.nextUrl.searchParams.get("symbols") ?? "";
  const symbols = symbolsParam
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  if (symbols.length === 0) {
    return NextResponse.json({ quotes: {}, fx: { EUR: 1 } });
  }

  const quotes = await getQuotes(symbols);

  let fx: Record<string, number> = { EUR: 1 };
  if (request.nextUrl.searchParams.get("convert") === "EUR") {
    const currencies = Object.values(quotes)
      .map((q) => q?.currency)
      .filter((c): c is string => !!c);
    fx = await getFxRatesToEur(currencies);
  }

  return NextResponse.json({ quotes, fx });
}
