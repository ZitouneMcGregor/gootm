// lib/quotes.ts — accès aux cours de Bourse (API publique Yahoo Finance).
// Utilisé uniquement côté serveur (routes API / Server Actions), avec un cache
// mémoire simple pour éviter de marteler l'API.

export interface Quote {
  symbol: string;
  name: string | null;
  currency: string | null;
  exchange: string | null;
  price: number | null;
  previousClose: number | null;
  change: number | null;
  changePercent: number | null;
  fiftyTwoWeekLow: number | null;
  fiftyTwoWeekHigh: number | null;
  marketTime: number | null; // epoch secondes
}

export interface HistoryPoint {
  t: number; // epoch secondes
  c: number; // clôture
}

export interface History {
  symbol: string;
  currency: string | null;
  points: HistoryPoint[];
}

export interface TickerResult {
  symbol: string;
  name: string;
  exchange: string | null;
  type: string | null;
}

export type HistoryRange = "1mo" | "6mo" | "1y" | "5y" | "max";

const HISTORY_INTERVALS: Record<HistoryRange, string> = {
  "1mo": "1d",
  "6mo": "1d",
  "1y": "1wk",
  "5y": "1wk",
  max: "1mo",
};

// --- Cache mémoire (TTL en ms) ------------------------------------------------
const QUOTE_TTL = 60_000;
const HISTORY_TTL = 10 * 60_000;
const SEARCH_TTL = 60 * 60_000;
const ERROR_TTL = 30_000; // cache court des échecs pour ne pas réessayer en boucle

const cache = new Map<string, { expires: number; value: unknown }>();

function cacheGet<T>(key: string): T | undefined {
  const hit = cache.get(key);
  if (!hit) return undefined;
  if (hit.expires < Date.now()) {
    cache.delete(key);
    return undefined;
  }
  return hit.value as T;
}

function cacheSet(key: string, value: unknown, ttl: number) {
  // Petite purge pour éviter une croissance sans borne.
  if (cache.size > 500) {
    const now = Date.now();
    for (const [k, v] of cache) if (v.expires < now) cache.delete(k);
  }
  cache.set(key, { expires: Date.now() + ttl, value });
}

// --- Fetch Yahoo ---------------------------------------------------------------
const YAHOO_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
  Accept: "application/json",
};

async function yahooJson(url: string): Promise<unknown> {
  const res = await fetch(url, { headers: YAHOO_HEADERS, cache: "no-store" });
  if (!res.ok) throw new Error(`Yahoo ${res.status}`);
  return res.json();
}

function num(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

// Les places de Londres / Johannesburg cotent en sous-unités (pence, cents).
function subunitDivisor(currency: string | null): { divisor: number; currency: string | null } {
  if (currency === "GBp") return { divisor: 100, currency: "GBP" };
  if (currency === "ZAc") return { divisor: 100, currency: "ZAR" };
  return { divisor: 1, currency };
}

interface ChartResult {
  meta?: Record<string, unknown>;
  timestamp?: number[];
  indicators?: { quote?: { close?: (number | null)[] }[] };
}

async function fetchChart(symbol: string, range: string, interval: string): Promise<ChartResult> {
  const url =
    `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}` +
    `?range=${range}&interval=${interval}`;
  const json = (await yahooJson(url)) as {
    chart?: { result?: ChartResult[]; error?: { description?: string } | null };
  };
  const result = json.chart?.result?.[0];
  if (!result) throw new Error(json.chart?.error?.description ?? "Symbole introuvable");
  return result;
}

// --- Cours instantané ------------------------------------------------------------
export async function getQuote(symbol: string): Promise<Quote | null> {
  const key = `q:${symbol}`;
  const cached = cacheGet<Quote | null>(key);
  if (cached !== undefined) return cached;

  try {
    const result = await fetchChart(symbol, "1d", "1h");
    const meta = result.meta ?? {};
    const { divisor, currency } = subunitDivisor((meta.currency as string | null) ?? null);
    const scale = (v: number | null) => (v === null ? null : v / divisor);

    const price = scale(num(meta.regularMarketPrice));
    const previousClose = scale(num(meta.previousClose) ?? num(meta.chartPreviousClose));
    const change = price !== null && previousClose !== null ? price - previousClose : null;
    const changePercent =
      change !== null && previousClose ? (change / previousClose) * 100 : null;

    const quote: Quote = {
      symbol: (meta.symbol as string) ?? symbol,
      name: (meta.longName as string) ?? (meta.shortName as string) ?? null,
      currency,
      exchange: (meta.fullExchangeName as string) ?? (meta.exchangeName as string) ?? null,
      price,
      previousClose,
      change,
      changePercent,
      fiftyTwoWeekLow: scale(num(meta.fiftyTwoWeekLow)),
      fiftyTwoWeekHigh: scale(num(meta.fiftyTwoWeekHigh)),
      marketTime: num(meta.regularMarketTime),
    };
    cacheSet(key, quote, QUOTE_TTL);
    return quote;
  } catch {
    cacheSet(key, null, ERROR_TTL);
    return null;
  }
}

export async function getQuotes(symbols: string[]): Promise<Record<string, Quote | null>> {
  const unique = [...new Set(symbols.map((s) => s.trim()).filter(Boolean))].slice(0, 60);
  const entries = await Promise.all(
    unique.map(async (s) => [s, await getQuote(s)] as const)
  );
  return Object.fromEntries(entries);
}

/**
 * Taux de conversion vers l'euro pour les devises données (via les paires "USDEUR=X").
 * Retourne { USD: 0.92, EUR: 1, … } ; une devise absente = taux indisponible.
 */
export async function getFxRatesToEur(currencies: string[]): Promise<Record<string, number>> {
  const unique = [...new Set(currencies.filter((c) => c && c !== "EUR"))];
  const rates: Record<string, number> = { EUR: 1 };
  await Promise.all(
    unique.map(async (cur) => {
      const q = await getQuote(`${cur}EUR=X`);
      if (q?.price) rates[cur] = q.price;
    })
  );
  return rates;
}

// --- Historique (pour les graphiques) -------------------------------------------
export async function getHistory(symbol: string, range: HistoryRange): Promise<History | null> {
  const key = `h:${symbol}:${range}`;
  const cached = cacheGet<History | null>(key);
  if (cached !== undefined) return cached;

  try {
    const result = await fetchChart(symbol, range, HISTORY_INTERVALS[range]);
    const meta = result.meta ?? {};
    const { divisor, currency } = subunitDivisor((meta.currency as string | null) ?? null);
    const timestamps = result.timestamp ?? [];
    const closes = result.indicators?.quote?.[0]?.close ?? [];
    const points: HistoryPoint[] = [];
    for (let i = 0; i < timestamps.length; i++) {
      const c = closes[i];
      if (typeof c === "number" && Number.isFinite(c)) {
        points.push({ t: timestamps[i], c: c / divisor });
      }
    }
    const history: History = { symbol, currency, points };
    cacheSet(key, history, HISTORY_TTL);
    return history;
  } catch {
    cacheSet(key, null, ERROR_TTL);
    return null;
  }
}

// --- Recherche de symboles --------------------------------------------------------
export async function searchTickers(query: string): Promise<TickerResult[]> {
  const q = query.trim();
  if (q.length < 1) return [];
  const key = `s:${q.toLowerCase()}`;
  const cached = cacheGet<TickerResult[]>(key);
  if (cached !== undefined) return cached;

  try {
    const url =
      `https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(q)}` +
      `&quotesCount=8&newsCount=0&listsCount=0&enableFuzzyQuery=false`;
    const json = (await yahooJson(url)) as {
      quotes?: {
        symbol?: string;
        shortname?: string;
        longname?: string;
        exchDisp?: string;
        typeDisp?: string;
        quoteType?: string;
      }[];
    };
    const results: TickerResult[] = (json.quotes ?? [])
      .filter((r) => r.symbol && (r.shortname || r.longname))
      .map((r) => ({
        symbol: r.symbol!,
        name: r.longname ?? r.shortname ?? r.symbol!,
        exchange: r.exchDisp ?? null,
        type: r.typeDisp ?? r.quoteType ?? null,
      }));
    cacheSet(key, results, SEARCH_TTL);
    return results;
  } catch {
    cacheSet(key, [], ERROR_TTL);
    return [];
  }
}
