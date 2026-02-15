import { z } from "zod";

// ── Forex Factory Calendar Schemas ──────────────────────────────

export const forexFactoryEventSchema = z.object({
  title: z.string(),
  country: z.string(),
  date: z.string(), // "MM-dd-yyyy"
  time: z.string(), // "h:mma" or "All Day" or "Tentative"
  impact: z.string(), // "High", "Medium", "Low", "Holiday"
  forecast: z.string(),
  previous: z.string(),
});

export const forexFactoryResponseSchema = z.array(forexFactoryEventSchema);

export type ForexFactoryEvent = z.infer<typeof forexFactoryEventSchema>;

// ── Alpha Vantage Schemas ───────────────────────────────────────

export const alphaVantageRateSchema = z.object({
  "Realtime Currency Exchange Rate": z.object({
    "1. From_Currency Code": z.string(),
    "2. From_Currency Name": z.string(),
    "3. To_Currency Code": z.string(),
    "4. To_Currency Name": z.string(),
    "5. Exchange Rate": z.string(),
    "6. Last Refreshed": z.string(),
    "7. Time Zone": z.string(),
    "8. Bid Price": z.string(),
    "9. Ask Price": z.string(),
  }),
});

export const alphaVantageDailySchema = z.object({
  "Meta Data": z.object({
    "2. From Symbol": z.string(),
    "3. To Symbol": z.string(),
  }),
  "Time Series FX (Daily)": z.record(
    z.string(),
    z.object({
      "1. open": z.string(),
      "2. high": z.string(),
      "3. low": z.string(),
      "4. close": z.string(),
    })
  ),
});

export type AlphaVantageRateResponse = z.infer<typeof alphaVantageRateSchema>;
export type AlphaVantageDailyResponse = z.infer<typeof alphaVantageDailySchema>;

// ── Normalized Internal Types ───────────────────────────────────

export interface CalendarEvent {
  title: string;
  currency: string;
  dateTime: Date | null; // null for "All Day" or "Tentative"
  dateStr: string; // original date string for display
  timeStr: string; // original time string for display
  impact: "high" | "medium" | "low" | "holiday";
  forecast: string;
  previous: string;
}

export interface PairPrice {
  symbol: string;
  from: string;
  to: string;
  rate: number;
  bid: number;
  ask: number;
  lastRefreshed: string;
}

export interface PairDailyData {
  symbol: string;
  from: string;
  to: string;
  previousClose: number;
  currentClose: number;
  dailyChangePips: number;
  dailyChangePct: number;
}

export interface MarketContext {
  fetchedAt: string; // ISO timestamp
  prices: PairPrice[];
  dailyData: PairDailyData[];
  upcomingEvents: CalendarEvent[];
  recentEvents: CalendarEvent[];
}

// ── Constants ───────────────────────────────────────────────────

/** Base pairs always included in market context */
export const BASE_PAIRS = [
  "EURUSD",
  "GBPUSD",
  "USDJPY",
  "USDCHF",
  "AUDUSD",
  "USDCAD",
  "NZDUSD",
  "XAUUSD",
] as const;

/** Map a currency code to the major pairs it affects */
export const CURRENCY_TO_PAIRS: Record<string, string[]> = {
  USD: ["EURUSD", "GBPUSD", "USDJPY", "USDCHF", "AUDUSD", "USDCAD", "NZDUSD", "XAUUSD"],
  EUR: ["EURUSD", "EURGBP", "EURJPY", "EURAUD", "EURCHF", "EURCAD", "EURNZD"],
  GBP: ["GBPUSD", "EURGBP", "GBPJPY", "GBPAUD", "GBPCHF", "GBPCAD", "GBPNZD"],
  JPY: ["USDJPY", "EURJPY", "GBPJPY", "AUDJPY", "CADJPY", "CHFJPY", "NZDJPY"],
  CHF: ["USDCHF", "EURCHF", "GBPCHF", "CHFJPY", "AUDCHF", "CADCHF", "NZDCHF"],
  AUD: ["AUDUSD", "EURAUD", "GBPAUD", "AUDJPY", "AUDCHF", "AUDCAD", "AUDNZD"],
  CAD: ["USDCAD", "EURCAD", "GBPCAD", "CADJPY", "AUDCAD", "CADCHF", "NZDCAD"],
  NZD: ["NZDUSD", "EURNZD", "GBPNZD", "NZDJPY", "AUDNZD", "NZDCAD", "NZDCHF"],
  XAU: ["XAUUSD"],
};

/** JPY pairs use 2 decimal places for pip calculation */
export const JPY_PAIRS = [
  "USDJPY", "EURJPY", "GBPJPY", "AUDJPY", "CADJPY", "CHFJPY", "NZDJPY",
];

/** Pip multiplier for calculating pip change from price difference */
export function getPipMultiplier(symbol: string): number {
  if (JPY_PAIRS.includes(symbol)) return 100;
  if (symbol === "XAUUSD") return 10; // Gold: 1 pip = 0.1
  return 10000; // Standard: 1 pip = 0.0001
}
