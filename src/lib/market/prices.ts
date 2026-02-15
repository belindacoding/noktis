import { getRedis } from "@/lib/redis";
import {
  alphaVantageRateSchema,
  alphaVantageDailySchema,
  type PairPrice,
  type PairDailyData,
  getPipMultiplier,
} from "./types";

const AV_BASE_URL = "https://www.alphavantage.co/query";
const RATE_CACHE_TTL = 900; // 15 minutes
const DAILY_CACHE_TTL = 86400; // 24 hours

function getApiKey(): string | null {
  return process.env.ALPHA_VANTAGE_API_KEY || null;
}

/**
 * Split a pair symbol into from/to currency codes.
 * "EURUSD" → { from: "EUR", to: "USD" }
 * "XAUUSD" → { from: "XAU", to: "USD" }
 */
export function splitPairToCurrencies(symbol: string): {
  from: string;
  to: string;
} {
  const upper = symbol.toUpperCase();
  if (upper.startsWith("XAU")) {
    return { from: "XAU", to: upper.slice(3) };
  }
  return { from: upper.slice(0, 3), to: upper.slice(3, 6) };
}

/**
 * Fetch realtime exchange rate for a single pair from Alpha Vantage.
 * Returns null on failure (graceful degradation).
 */
export async function fetchExchangeRate(
  from: string,
  to: string
): Promise<PairPrice | null> {
  const apiKey = getApiKey();
  if (!apiKey) return null;

  const symbol = `${from}${to}`;
  const cacheKey = `market:rate:${symbol}`;
  const redis = getRedis();

  // Check cache
  if (redis) {
    try {
      const cached = await redis.get<PairPrice>(cacheKey);
      if (cached) return cached;
    } catch {
      // Cache miss
    }
  }

  try {
    const url = `${AV_BASE_URL}?function=CURRENCY_EXCHANGE_RATE&from_currency=${from}&to_currency=${to}&apikey=${apiKey}`;
    const response = await fetch(url);

    if (!response.ok) {
      console.error(`Alpha Vantage rate fetch failed for ${symbol}: ${response.status}`);
      return null;
    }

    const json = await response.json();
    const parsed = alphaVantageRateSchema.safeParse(json);

    if (!parsed.success) {
      // Check for API rate limit message
      if (json?.Note || json?.Information) {
        console.warn(`Alpha Vantage rate limit hit for ${symbol}`);
      } else {
        console.error(`Alpha Vantage rate parse error for ${symbol}:`, parsed.error.message);
      }
      return null;
    }

    const data = parsed.data["Realtime Currency Exchange Rate"];
    const result: PairPrice = {
      symbol,
      from: data["1. From_Currency Code"],
      to: data["3. To_Currency Code"],
      rate: parseFloat(data["5. Exchange Rate"]),
      bid: parseFloat(data["8. Bid Price"]),
      ask: parseFloat(data["9. Ask Price"]),
      lastRefreshed: data["6. Last Refreshed"],
    };

    // Cache result
    if (redis) {
      try {
        await redis.set(cacheKey, result, { ex: RATE_CACHE_TTL });
      } catch {
        // Cache write failure is non-critical
      }
    }

    return result;
  } catch (error) {
    console.error(`Alpha Vantage rate fetch error for ${from}${to}:`, error);
    return null;
  }
}

/**
 * Fetch daily FX data and compute daily change in pips and percent.
 * Returns null on failure.
 */
export async function fetchDailyData(
  from: string,
  to: string
): Promise<PairDailyData | null> {
  const apiKey = getApiKey();
  if (!apiKey) return null;

  const symbol = `${from}${to}`;
  const cacheKey = `market:daily:${symbol}`;
  const redis = getRedis();

  // Check cache
  if (redis) {
    try {
      const cached = await redis.get<PairDailyData>(cacheKey);
      if (cached) return cached;
    } catch {
      // Cache miss
    }
  }

  try {
    const url = `${AV_BASE_URL}?function=FX_DAILY&from_symbol=${from}&to_symbol=${to}&outputsize=compact&apikey=${apiKey}`;
    const response = await fetch(url);

    if (!response.ok) {
      console.error(`Alpha Vantage daily fetch failed for ${symbol}: ${response.status}`);
      return null;
    }

    const json = await response.json();
    const parsed = alphaVantageDailySchema.safeParse(json);

    if (!parsed.success) {
      if (json?.Note || json?.Information) {
        console.warn(`Alpha Vantage rate limit hit for ${symbol} daily`);
      } else {
        console.error(`Alpha Vantage daily parse error for ${symbol}:`, parsed.error.message);
      }
      return null;
    }

    const timeSeries = parsed.data["Time Series FX (Daily)"];
    const dates = Object.keys(timeSeries).sort().reverse(); // Most recent first

    if (dates.length < 2) return null;

    const currentClose = parseFloat(timeSeries[dates[0]]["4. close"]);
    const previousClose = parseFloat(timeSeries[dates[1]]["4. close"]);
    const priceChange = currentClose - previousClose;
    const pipMultiplier = getPipMultiplier(symbol);

    const result: PairDailyData = {
      symbol,
      from,
      to,
      previousClose,
      currentClose,
      dailyChangePips: Math.round(priceChange * pipMultiplier * 10) / 10,
      dailyChangePct:
        previousClose !== 0
          ? Math.round((priceChange / previousClose) * 10000) / 100
          : 0,
    };

    // Cache result
    if (redis) {
      try {
        await redis.set(cacheKey, result, { ex: DAILY_CACHE_TTL });
      } catch {
        // Cache write failure is non-critical
      }
    }

    return result;
  } catch (error) {
    console.error(`Alpha Vantage daily fetch error for ${from}${to}:`, error);
    return null;
  }
}

/**
 * Batch fetch prices and daily data for multiple pairs.
 * Uses Promise.allSettled for graceful per-pair failure.
 * Adds a small delay between requests to respect Alpha Vantage rate limits (25/min).
 */
export async function fetchPricesForPairs(
  symbols: string[]
): Promise<{ prices: PairPrice[]; dailyData: PairDailyData[] }> {
  const prices: PairPrice[] = [];
  const dailyData: PairDailyData[] = [];

  // Process in batches of 5 with 1.5s delay between batches to stay under 25/min
  const batchSize = 5;
  for (let i = 0; i < symbols.length; i += batchSize) {
    const batch = symbols.slice(i, i + batchSize);

    const ratePromises = batch.map((symbol) => {
      const { from, to } = splitPairToCurrencies(symbol);
      return fetchExchangeRate(from, to);
    });
    const dailyPromises = batch.map((symbol) => {
      const { from, to } = splitPairToCurrencies(symbol);
      return fetchDailyData(from, to);
    });

    const [rateResults, dailyResults] = await Promise.all([
      Promise.allSettled(ratePromises),
      Promise.allSettled(dailyPromises),
    ]);

    for (const r of rateResults) {
      if (r.status === "fulfilled" && r.value) {
        prices.push(r.value);
      }
    }
    for (const d of dailyResults) {
      if (d.status === "fulfilled" && d.value) {
        dailyData.push(d.value);
      }
    }

    // Delay between batches (skip after last batch)
    if (i + batchSize < symbols.length) {
      await new Promise((resolve) => setTimeout(resolve, 1500));
    }
  }

  return { prices, dailyData };
}
