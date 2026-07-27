import { NextRequest, NextResponse } from "next/server";
import { getQuotes, getFxRatesToEur, normalizeMarketSymbol } from "@/lib/quotes";

export const dynamic = "force-dynamic";

/**
 * GET /api/quotes?symbols=AIR.PA,NVDA[&convert=EUR]
 * Retourne les cours des symboles demandés et, si `convert=EUR`,
 * les taux de change vers l'euro des devises rencontrées.
 */
export async function GET(request: NextRequest) {
  const symbolsParam = request.nextUrl.searchParams.get("symbols") ?? "";
  if (symbolsParam.length > 2_500) {
    return NextResponse.json({ error: "Liste de symboles trop longue." }, { status: 400 });
  }

  const requestedSymbols = symbolsParam
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (requestedSymbols.length > 60) {
    return NextResponse.json({ error: "Maximum 60 symboles par requête." }, { status: 400 });
  }
  const invalidSymbols = requestedSymbols.filter((symbol) => !normalizeMarketSymbol(symbol));
  if (invalidSymbols.length > 0) {
    return NextResponse.json(
      { error: "Un ou plusieurs symboles sont invalides.", invalidSymbols },
      { status: 400 }
    );
  }
  const symbols = [...new Set(requestedSymbols)];

  if (symbols.length === 0) {
    return NextResponse.json({
      quotes: {},
      fx: { EUR: 1 },
      unavailableSymbols: [],
      unavailableCurrencies: [],
      status: "complete",
      fetchedAt: new Date().toISOString(),
    });
  }

  const quotes = await getQuotes(symbols);
  const unavailableSymbols = symbols.filter((symbol) => quotes[symbol]?.price == null);

  let fx: Record<string, number> = { EUR: 1 };
  let unavailableCurrencies: string[] = [];
  if (request.nextUrl.searchParams.get("convert") === "EUR") {
    const currencies = [
      ...new Set(
        Object.values(quotes)
          .map((q) => q?.currency)
          .filter((c): c is string => !!c)
      ),
    ];
    fx = await getFxRatesToEur(currencies);
    unavailableCurrencies = currencies.filter((currency) => fx[currency] == null);
  }

  const missingCount = unavailableSymbols.length + unavailableCurrencies.length;
  const status =
    unavailableSymbols.length === symbols.length
      ? "unavailable"
      : missingCount > 0
        ? "partial"
        : "complete";

  return NextResponse.json(
    {
      quotes,
      fx,
      unavailableSymbols,
      unavailableCurrencies,
      status,
      fetchedAt: new Date().toISOString(),
    },
    {
      headers: {
        "Cache-Control": "private, no-store",
      },
    }
  );
}
