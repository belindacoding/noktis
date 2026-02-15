import { getRedis } from "@/lib/redis";
import {
  forexFactoryResponseSchema,
  type CalendarEvent,
  type ForexFactoryEvent,
} from "./types";

const FF_CALENDAR_URL =
  "https://nfs.faireconomy.media/ff_calendar_thisweek.json";
const CACHE_KEY = "market:calendar:week";
const CACHE_TTL_SECONDS = 3600; // 1 hour

/**
 * Parse a Forex Factory date + time into a Date object.
 * Date format: "MM-dd-yyyy", Time format: "h:mma" (EST) or "All Day"/"Tentative"
 */
function parseFFDateTime(
  dateStr: string,
  timeStr: string
): Date | null {
  if (!timeStr || timeStr === "All Day" || timeStr === "Tentative" || timeStr === "") {
    return null;
  }

  try {
    // Parse date: "01-15-2026" → month=01, day=15, year=2026
    const [month, day, year] = dateStr.split("-");

    // Parse time: "8:30am" → 08:30, "1:45pm" → 13:45
    const isPM = timeStr.toLowerCase().includes("pm");
    const timePart = timeStr.replace(/[ap]m/i, "");
    const [hourStr, minStr] = timePart.split(":");
    let hour = parseInt(hourStr, 10);
    const min = parseInt(minStr || "0", 10);

    if (isPM && hour !== 12) hour += 12;
    if (!isPM && hour === 12) hour = 0;

    // FF times are in EST (UTC-5). Convert to UTC.
    const estDate = new Date(
      `${year}-${month}-${day}T${String(hour).padStart(2, "0")}:${String(min).padStart(2, "0")}:00-05:00`
    );
    return estDate;
  } catch {
    return null;
  }
}

/**
 * Normalize a Forex Factory event into our internal format.
 */
function normalizeEvent(raw: ForexFactoryEvent): CalendarEvent {
  const impactMap: Record<string, CalendarEvent["impact"]> = {
    High: "high",
    Medium: "medium",
    Low: "low",
    Holiday: "holiday",
  };

  return {
    title: raw.title,
    currency: raw.country,
    dateTime: parseFFDateTime(raw.date, raw.time),
    dateStr: raw.date,
    timeStr: raw.time,
    impact: impactMap[raw.impact] ?? "low",
    forecast: raw.forecast,
    previous: raw.previous,
  };
}

/**
 * Fetch this week's calendar events from Forex Factory.
 * Results are cached in Redis for 1 hour.
 */
export async function fetchCalendarEvents(): Promise<CalendarEvent[]> {
  const redis = getRedis();

  // Check cache
  if (redis) {
    try {
      const cached = await redis.get<CalendarEvent[]>(CACHE_KEY);
      if (cached) return cached;
    } catch {
      // Cache miss — continue
    }
  }

  try {
    const response = await fetch(FF_CALENDAR_URL, {
      next: { revalidate: CACHE_TTL_SECONDS },
    });

    if (!response.ok) {
      console.error(`Forex Factory calendar fetch failed: ${response.status}`);
      return [];
    }

    const json = await response.json();
    const parsed = forexFactoryResponseSchema.safeParse(json);

    if (!parsed.success) {
      console.error("Forex Factory calendar parse error:", parsed.error.message);
      return [];
    }

    const events = parsed.data.map(normalizeEvent);

    // Cache result
    if (redis) {
      try {
        await redis.set(CACHE_KEY, events, { ex: CACHE_TTL_SECONDS });
      } catch {
        // Cache write failure is non-critical
      }
    }

    return events;
  } catch (error) {
    console.error("Forex Factory calendar fetch error:", error);
    return [];
  }
}

/**
 * Get upcoming high/medium impact events within the given time window.
 */
export async function getUpcomingEvents(
  currencies: string[],
  hoursAhead = 48
): Promise<CalendarEvent[]> {
  const events = await fetchCalendarEvents();
  const now = Date.now();
  const cutoff = now + hoursAhead * 60 * 60 * 1000;
  const currencySet = new Set(currencies.map((c) => c.toUpperCase()));

  return events.filter((e) => {
    if (e.impact !== "high" && e.impact !== "medium") return false;
    if (!currencySet.has(e.currency.toUpperCase())) return false;
    if (!e.dateTime) return e.impact === "high"; // Include "All Day" high-impact
    const time = e.dateTime.getTime();
    return time > now && time <= cutoff;
  });
}

/**
 * Get recent high/medium impact events that already occurred.
 */
export async function getRecentEvents(
  currencies: string[],
  hoursBehind = 24
): Promise<CalendarEvent[]> {
  const events = await fetchCalendarEvents();
  const now = Date.now();
  const cutoff = now - hoursBehind * 60 * 60 * 1000;
  const currencySet = new Set(currencies.map((c) => c.toUpperCase()));

  return events.filter((e) => {
    if (e.impact !== "high" && e.impact !== "medium") return false;
    if (!currencySet.has(e.currency.toUpperCase())) return false;
    if (!e.dateTime) return false;
    const time = e.dateTime.getTime();
    return time <= now && time >= cutoff;
  });
}

/**
 * Extract unique currency codes from pair symbols.
 * e.g. ["EURUSD", "GBPJPY"] → ["EUR", "USD", "GBP", "JPY"]
 */
export function extractCurrenciesFromPairs(pairs: string[]): string[] {
  const currencies = new Set<string>();
  for (const pair of pairs) {
    const upper = pair.toUpperCase();
    if (upper.startsWith("XAU")) {
      currencies.add("XAU");
      currencies.add(upper.slice(3));
    } else if (upper.length >= 6) {
      currencies.add(upper.slice(0, 3));
      currencies.add(upper.slice(3, 6));
    }
  }
  return Array.from(currencies);
}
