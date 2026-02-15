import { getRedis } from "@/lib/redis";
import { getTopTradedPairs, getOpenTradesByUserId } from "@/db/queries/trades";
import { fetchPricesForPairs } from "./prices";
import {
  fetchCalendarEvents,
  getUpcomingEvents,
  getRecentEvents,
  extractCurrenciesFromPairs,
} from "./calendar";
import { BASE_PAIRS, type MarketContext } from "./types";

const CACHE_KEY_PREFIX = "market:context";
const CACHE_TTL_SECONDS = 900; // 15 minutes

/**
 * Build a unified market context for a user, combining their traded pairs
 * with base pairs and fetching prices + calendar data.
 */
export async function buildMarketContext(
  userId: string
): Promise<MarketContext> {
  const cacheKey = `${CACHE_KEY_PREFIX}:${userId}`;
  const redis = getRedis();

  // Check cache
  if (redis) {
    try {
      const cached = await redis.get<MarketContext>(cacheKey);
      if (cached) return cached;
    } catch {
      // Cache miss
    }
  }

  // 1. Get user's pairs from DB
  const [topPairs, openTrades] = await Promise.all([
    getTopTradedPairs(userId, 5),
    getOpenTradesByUserId(userId),
  ]);

  const openPositionPairs = [...new Set(openTrades.map((t) => t.symbol))];

  // 2. Merge with base pairs and deduplicate
  const allPairs = [
    ...new Set([...BASE_PAIRS, ...topPairs, ...openPositionPairs]),
  ];

  // 3. Extract currencies for calendar filtering
  const currencies = extractCurrenciesFromPairs(allPairs);

  // 4. Fetch prices + calendar in parallel
  const [priceData, upcomingEvents, recentEvents] = await Promise.all([
    fetchPricesForPairs(allPairs).catch(() => ({ prices: [], dailyData: [] })),
    getUpcomingEvents(currencies, 48).catch(() => []),
    getRecentEvents(currencies, 24).catch(() => []),
  ]);

  const context: MarketContext = {
    fetchedAt: new Date().toISOString(),
    prices: priceData.prices,
    dailyData: priceData.dailyData,
    upcomingEvents,
    recentEvents,
  };

  // Cache result
  if (redis) {
    try {
      await redis.set(cacheKey, context, { ex: CACHE_TTL_SECONDS });
    } catch {
      // Cache write failure is non-critical
    }
  }

  return context;
}

/**
 * Format market context into a text block for AI prompt injection.
 */
export function formatMarketContextForAI(context: MarketContext): string {
  const lines: string[] = [];
  lines.push(`MARKET DATA (as of ${context.fetchedAt}, ~15min delay):`);

  // Current prices section
  if (context.prices.length > 0 || context.dailyData.length > 0) {
    lines.push("");
    lines.push("CURRENT PRICES:");

    // Build a map of daily data for easy lookup
    const dailyMap = new Map(context.dailyData.map((d) => [d.symbol, d]));

    for (const price of context.prices) {
      const daily = dailyMap.get(price.symbol);
      let line = `  ${price.symbol}: ${price.rate.toFixed(price.symbol.includes("JPY") ? 3 : 5)}`;
      if (daily) {
        const sign = daily.dailyChangePips >= 0 ? "+" : "";
        line += ` | Daily: ${sign}${daily.dailyChangePips} pips (${sign}${daily.dailyChangePct}%)`;
      }
      lines.push(line);
    }
  }

  // Upcoming events section
  if (context.upcomingEvents.length > 0) {
    lines.push("");
    lines.push("UPCOMING EVENTS (next 48h):");
    for (const event of context.upcomingEvents) {
      const time = event.dateTime
        ? event.dateTime.toISOString().replace("T", " ").slice(0, 16) + " UTC"
        : `${event.dateStr} ${event.timeStr}`;
      const forecast = event.forecast ? ` | Forecast: ${event.forecast}` : "";
      const previous = event.previous ? ` | Previous: ${event.previous}` : "";
      lines.push(
        `  ${time} | ${event.currency} | ${event.impact.charAt(0).toUpperCase() + event.impact.slice(1)} | ${event.title}${forecast}${previous}`
      );
    }
  }

  // Recent events section
  if (context.recentEvents.length > 0) {
    lines.push("");
    lines.push("RECENT EVENTS (last 24h):");
    for (const event of context.recentEvents) {
      const time = event.dateTime
        ? event.dateTime.toISOString().replace("T", " ").slice(0, 16) + " UTC"
        : `${event.dateStr} ${event.timeStr}`;
      const forecast = event.forecast ? ` | Forecast: ${event.forecast}` : "";
      const previous = event.previous ? ` | Previous: ${event.previous}` : "";
      lines.push(
        `  ${time} | ${event.currency} | ${event.impact.charAt(0).toUpperCase() + event.impact.slice(1)} | ${event.title}${forecast}${previous}`
      );
    }
  }

  if (
    context.prices.length === 0 &&
    context.upcomingEvents.length === 0 &&
    context.recentEvents.length === 0
  ) {
    lines.push("  (No market data currently available)");
  }

  return lines.join("\n");
}
