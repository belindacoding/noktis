import {
  getOpenTradesByUserId,
  getRecentlyTradedSymbols,
} from "@/db/queries/trades";
import { createMarketEventAlert } from "@/db/queries/market-alerts";
import { getUpcomingEvents, extractCurrenciesFromPairs } from "./calendar";
import { CURRENCY_TO_PAIRS, type CalendarEvent } from "./types";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";

/**
 * Check if a calendar event's currency affects any of the given pairs.
 */
function eventAffectsPairs(
  event: CalendarEvent,
  pairs: string[]
): boolean {
  const affectedPairs = CURRENCY_TO_PAIRS[event.currency.toUpperCase()] ?? [];
  return pairs.some((p) => affectedPairs.includes(p.toUpperCase()));
}

/**
 * Generate market alerts for a single user based on their positions
 * and upcoming economic events.
 */
export async function generateMarketAlerts(userId: string): Promise<number> {
  let alertCount = 0;

  // 1. Get user's open positions and recently traded symbols
  const [openTrades, recentSymbols] = await Promise.all([
    getOpenTradesByUserId(userId),
    getRecentlyTradedSymbols(userId, 7),
  ]);

  const openPairs = [...new Set(openTrades.map((t) => t.symbol))];
  const allRelevantPairs = [...new Set([...openPairs, ...recentSymbols])];

  if (allRelevantPairs.length === 0) return 0;

  // 2. Fetch upcoming events (next 4 hours) for relevant currencies
  const currencies = extractCurrenciesFromPairs(allRelevantPairs);
  const upcomingEvents = await getUpcomingEvents(currencies, 4);

  if (upcomingEvents.length === 0) return 0;

  // 3. Generate alerts based on impact + position overlap
  for (const event of upcomingEvents) {
    const eventDate = event.dateTime
      ? event.dateTime.toISOString().slice(0, 16)
      : event.dateStr;

    const affectsOpenPositions = eventAffectsPairs(event, openPairs);
    const affectsRecentPairs = eventAffectsPairs(event, recentSymbols);

    const timeStr = event.dateTime
      ? event.dateTime.toISOString().replace("T", " ").slice(0, 16) + " UTC"
      : `${event.dateStr} ${event.timeStr}`;

    // High-impact event + open positions → critical
    if (event.impact === "high" && affectsOpenPositions) {
      const affectedOpenPairs = openPairs.filter((p) =>
        (CURRENCY_TO_PAIRS[event.currency.toUpperCase()] ?? []).includes(p.toUpperCase())
      );

      await createMarketEventAlert({
        userId,
        eventTitle: event.title,
        eventDate,
        severity: "critical",
        title: `High-Impact Event: ${event.title}`,
        content: `${event.title} (${event.currency}) is scheduled at ${timeStr}. You have open positions in ${affectedOpenPairs.join(", ")}. Consider reviewing your risk exposure before this release.${event.forecast ? ` Forecast: ${event.forecast}.` : ""}${event.previous ? ` Previous: ${event.previous}.` : ""}`,
        metadata: {
          currency: event.currency,
          impact: event.impact,
          affectedPairs: affectedOpenPairs,
          hasOpenPositions: true,
        },
      });
      alertCount++;
    }
    // High-impact event on recently traded pairs → warning
    else if (event.impact === "high" && affectsRecentPairs) {
      await createMarketEventAlert({
        userId,
        eventTitle: event.title,
        eventDate,
        severity: "warning",
        title: `Upcoming: ${event.title}`,
        content: `${event.title} (${event.currency}) is scheduled at ${timeStr}. This may affect pairs you've recently traded. Be cautious with new entries on ${event.currency} pairs around this time.${event.forecast ? ` Forecast: ${event.forecast}.` : ""}${event.previous ? ` Previous: ${event.previous}.` : ""}`,
        metadata: {
          currency: event.currency,
          impact: event.impact,
          hasOpenPositions: false,
        },
      });
      alertCount++;
    }
    // Medium-impact event + open positions → info
    else if (event.impact === "medium" && affectsOpenPositions) {
      await createMarketEventAlert({
        userId,
        eventTitle: event.title,
        eventDate,
        severity: "info",
        title: `Event Notice: ${event.title}`,
        content: `${event.title} (${event.currency}) is scheduled at ${timeStr}. You have open positions on affected pairs. Impact is expected to be moderate.${event.forecast ? ` Forecast: ${event.forecast}.` : ""}`,
        metadata: {
          currency: event.currency,
          impact: event.impact,
          hasOpenPositions: true,
        },
      });
      alertCount++;
    }
  }

  return alertCount;
}

/**
 * Generate market alerts for all active users.
 * Processes users with error isolation so one failure doesn't stop the batch.
 */
export async function generateAlertsForAllUsers(): Promise<{
  processed: number;
  alerts: number;
  errors: number;
}> {
  // Get active users (limit to 100 to keep cron within time budget)
  const activeUsers = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.onboardingCompleted, true))
    .limit(100);

  let totalAlerts = 0;
  let errorCount = 0;

  for (const user of activeUsers) {
    try {
      const count = await generateMarketAlerts(user.id);
      totalAlerts += count;
    } catch (error) {
      console.error(`Market alert generation failed for user ${user.id}:`, error);
      errorCount++;
    }
  }

  return {
    processed: activeUsers.length,
    alerts: totalAlerts,
    errors: errorCount,
  };
}
