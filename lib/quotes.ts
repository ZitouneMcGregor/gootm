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

const MARKET_SYMBOL_PATTERN = /^[A-Z0-9^=._-]{1,32}$/i;
const MAX_SEARCH_LENGTH = 100;

export function normalizeMarketSymbol(value: string): string | null {
  const symbol = value.trim();
  return MARKET_SYMBOL_PATTERN.test(symbol) ? symbol : null;
}

export function normalizeTickerQuery(value: string): string | null {
  const query = value.trim().replace(/\s+/g, " ");
  return query.length > 0 && query.length <= MAX_SEARCH_LENGTH ? query : null;
}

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
const YAHOO_TIMEOUT_MS = 8_000;
const MAX_YAHOO_RESPONSE_BYTES = 5 * 1024 * 1024;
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
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), YAHOO_TIMEOUT_MS);

  try {
    const res = await fetch(url, {
      headers: YAHOO_HEADERS,
      cache: "no-store",
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`Yahoo ${res.status}`);

    const contentType = res.headers.get("content-type") ?? "";
    if (!contentType.toLowerCase().includes("json")) {
      throw new Error("Réponse Yahoo inattendue");
    }
    const contentLength = Number(res.headers.get("content-length") ?? 0);
    if (Number.isFinite(contentLength) && contentLength > MAX_YAHOO_RESPONSE_BYTES) {
      throw new Error("Réponse Yahoo trop volumineuse");
    }

    return await res.json();
  } finally {
    clearTimeout(timeout);
  }
}

function num(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

function positiveNum(v: unknown): number | null {
  const value = num(v);
  return value !== null && value >= 0 ? value : null;
}

function shortString(v: unknown, maxLength = 160): string | null {
  return typeof v === "string" && v.length <= maxLength ? v : null;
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
  const safeSymbol = normalizeMarketSymbol(symbol);
  if (!safeSymbol) throw new Error("Symbole invalide");

  const url =
    `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(safeSymbol)}` +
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
  const safeSymbol = normalizeMarketSymbol(symbol);
  if (!safeSymbol) return null;

  const key = `q:${safeSymbol}`;
  const cached = cacheGet<Quote | null>(key);
  if (cached !== undefined) return cached;

  try {
    const result = await fetchChart(safeSymbol, "1d", "1h");
    const meta = result.meta ?? {};
    const { divisor, currency } = subunitDivisor(shortString(meta.currency, 8));
    const scale = (v: number | null) => (v === null ? null : v / divisor);

    const price = scale(positiveNum(meta.regularMarketPrice));
    const previousClose = scale(
      positiveNum(meta.previousClose) ?? positiveNum(meta.chartPreviousClose)
    );
    const change = price !== null && previousClose !== null ? price - previousClose : null;
    const changePercent = change !== null && previousClose ? (change / previousClose) * 100 : null;

    const quote: Quote = {
      symbol: shortString(meta.symbol, 32) ?? safeSymbol,
      name: shortString(meta.longName) ?? shortString(meta.shortName) ?? null,
      currency,
      exchange:
        shortString(meta.fullExchangeName, 80) ?? shortString(meta.exchangeName, 80) ?? null,
      price,
      previousClose,
      change,
      changePercent,
      fiftyTwoWeekLow: scale(positiveNum(meta.fiftyTwoWeekLow)),
      fiftyTwoWeekHigh: scale(positiveNum(meta.fiftyTwoWeekHigh)),
      marketTime: positiveNum(meta.regularMarketTime),
    };
    cacheSet(key, quote, QUOTE_TTL);
    return quote;
  } catch {
    cacheSet(key, null, ERROR_TTL);
    return null;
  }
}

export async function getQuotes(symbols: string[]): Promise<Record<string, Quote | null>> {
  const unique = [
    ...new Set(
      symbols.map(normalizeMarketSymbol).filter((symbol): symbol is string => symbol !== null)
    ),
  ].slice(0, 60);
  const entries = await Promise.all(unique.map(async (s) => [s, await getQuote(s)] as const));
  return Object.fromEntries(entries);
}

/**
 * Taux de conversion vers l'euro pour les devises données (via les paires "USDEUR=X").
 * Retourne { USD: 0.92, EUR: 1, … } ; une devise absente = taux indisponible.
 */
export async function getFxRatesToEur(currencies: string[]): Promise<Record<string, number>> {
  const unique = [
    ...new Set(
      currencies
        .map((currency) => currency.trim().toUpperCase())
        .filter((currency) => /^[A-Z]{3}$/.test(currency) && currency !== "EUR")
    ),
  ];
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
  const safeSymbol = normalizeMarketSymbol(symbol);
  if (!safeSymbol) return null;

  const key = `h:${safeSymbol}:${range}`;
  const cached = cacheGet<History | null>(key);
  if (cached !== undefined) return cached;

  try {
    const result = await fetchChart(safeSymbol, range, HISTORY_INTERVALS[range]);
    const meta = result.meta ?? {};
    const { divisor, currency } = subunitDivisor(shortString(meta.currency, 8));
    const timestamps = (result.timestamp ?? []).slice(0, 20_000);
    const closes = (result.indicators?.quote?.[0]?.close ?? []).slice(0, 20_000);
    const points: HistoryPoint[] = [];
    for (let i = 0; i < timestamps.length; i++) {
      const timestamp = positiveNum(timestamps[i]);
      const c = closes[i];
      if (timestamp !== null && typeof c === "number" && Number.isFinite(c) && c >= 0) {
        points.push({ t: timestamp, c: c / divisor });
      }
    }
    if (points.length === 0) throw new Error("Historique vide");
    const history: History = { symbol: safeSymbol, currency, points };
    cacheSet(key, history, HISTORY_TTL);
    return history;
  } catch {
    cacheSet(key, null, ERROR_TTL);
    return null;
  }
}

// --- Recherche de symboles --------------------------------------------------------
export async function searchTickers(query: string): Promise<TickerResult[]> {
  const q = normalizeTickerQuery(query);
  if (!q) return [];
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
    const results: TickerResult[] = (Array.isArray(json.quotes) ? json.quotes : [])
      .flatMap((result) => {
        const symbol = normalizeMarketSymbol(result.symbol ?? "");
        const name = shortString(result.longname) ?? shortString(result.shortname);
        if (!symbol || !name) return [];
        return [
          {
            symbol,
            name,
            exchange: shortString(result.exchDisp, 80),
            type: shortString(result.typeDisp, 80) ?? shortString(result.quoteType, 80),
          },
        ];
      })
      .slice(0, 8);
    cacheSet(key, results, SEARCH_TTL);
    return results;
  } catch {
    cacheSet(key, [], ERROR_TTL);
    return [];
  }
}
