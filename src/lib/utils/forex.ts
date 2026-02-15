// JPY pairs have 2 decimal places, others have 4
const JPY_PAIRS = [
  "USDJPY",
  "EURJPY",
  "GBPJPY",
  "AUDJPY",
  "NZDJPY",
  "CADJPY",
  "CHFJPY",
];

/**
 * Calculate pips between two prices for a given currency pair
 */
export function calculatePips(
  symbol: string,
  entryPrice: number,
  exitPrice: number,
  direction: "long" | "short"
): number {
  const isJpy = JPY_PAIRS.includes(symbol.toUpperCase());
  const pipMultiplier = isJpy ? 100 : 10000;

  if (direction === "long") {
    return (exitPrice - entryPrice) * pipMultiplier;
  } else {
    return (entryPrice - exitPrice) * pipMultiplier;
  }
}

/**
 * Calculate pip value in account currency.
 * Simplified calculation for common cases.
 */
export function calculatePipValue(
  symbol: string,
  lotSize: number,
  accountCurrency: string = "USD"
): number {
  const isJpy = JPY_PAIRS.includes(symbol.toUpperCase());

  if (accountCurrency === "USD") {
    if (symbol.endsWith("USD")) {
      return isJpy
        ? lotSize * 100000 * 0.01
        : lotSize * 100000 * 0.0001;
    }
    return lotSize * 10; // ~$10 per pip per standard lot (approximation)
  }

  return lotSize * 10; // Fallback approximation
}

/**
 * Detect which forex trading session a trade occurred in
 */
export type ForexSession =
  | "asian"
  | "london_open"
  | "london"
  | "overlap"
  | "new_york"
  | "off_hours";

export function detectSession(openedAt: Date): ForexSession {
  const utcDay = openedAt.getUTCDay(); // 0=Sun, 6=Sat
  const utcHour = openedAt.getUTCHours();

  // Forex market is closed from Friday 21:00 UTC to Sunday 21:00 UTC
  const isWeekendClosed =
    (utcDay === 5 && utcHour >= 21) || // Friday after close
    utcDay === 6 ||                     // All Saturday
    (utcDay === 0 && utcHour < 21);     // Sunday before open

  if (isWeekendClosed) return "off_hours";

  if (utcHour >= 12 && utcHour < 16) return "overlap";
  if (utcHour >= 7 && utcHour < 9) return "london_open";
  if (utcHour >= 8 && utcHour < 12) return "london";
  if (utcHour >= 13 && utcHour < 21) return "new_york";
  if (utcHour >= 0 && utcHour < 8) return "asian";
  return "off_hours";
}

/**
 * Get day of week from a date (lowercase)
 */
export function getDayOfWeek(date: Date): string {
  return [
    "sunday",
    "monday",
    "tuesday",
    "wednesday",
    "thursday",
    "friday",
    "saturday",
  ][date.getUTCDay()];
}

/**
 * Calculate trade duration in minutes
 */
export function calculateDuration(openedAt: Date, closedAt: Date): number {
  return Math.round(
    (closedAt.getTime() - openedAt.getTime()) / (1000 * 60)
  );
}

/**
 * Calculate R-Multiple (risk multiple)
 */
export function calculateRMultiple(params: {
  entryPrice: number;
  exitPrice: number;
  stopLoss: number;
  direction: "long" | "short";
}): number | null {
  const { entryPrice, exitPrice, stopLoss, direction } = params;

  if (!stopLoss) return null;

  const risk =
    direction === "long" ? entryPrice - stopLoss : stopLoss - entryPrice;

  if (risk <= 0) return null;

  const reward =
    direction === "long" ? exitPrice - entryPrice : entryPrice - exitPrice;

  return Number((reward / risk).toFixed(2));
}

/**
 * Normalize currency pair symbol to standard format
 */
export function normalizeSymbol(symbol: string): string {
  return symbol.replace(/[\/\s\-_.]/g, "").toUpperCase();
}

/**
 * Validate if a string is a known forex pair
 */
const MAJOR_PAIRS = [
  "EURUSD",
  "GBPUSD",
  "USDJPY",
  "USDCHF",
  "AUDUSD",
  "NZDUSD",
  "USDCAD",
];
const MINOR_PAIRS = [
  "EURGBP",
  "EURJPY",
  "GBPJPY",
  "EURCHF",
  "EURAUD",
  "EURNZD",
  "EURCAD",
  "GBPCHF",
  "GBPAUD",
  "GBPNZD",
  "GBPCAD",
  "AUDJPY",
  "AUDNZD",
  "AUDCAD",
  "AUDCHF",
  "NZDJPY",
  "NZDCAD",
  "NZDCHF",
  "CADJPY",
  "CADCHF",
  "CHFJPY",
];
const EXOTIC_PAIRS = [
  "USDSGD",
  "USDHKD",
  "USDTRY",
  "USDMXN",
  "USDZAR",
  "USDNOK",
  "USDSEK",
  "USDPLN",
  "USDCZK",
  "USDHUF",
  "EURTRY",
  "EURMXN",
  "EURZAR",
  "EURNOK",
  "EURSEK",
  "EURPLN",
  "GBPSGD",
  "GBPTRY",
  "GBPMXN",
  "GBPZAR",
];
const METAL_PAIRS = ["XAUUSD", "XAGUSD", "XAUEUR"];

export const ALL_FOREX_SYMBOLS = [
  ...MAJOR_PAIRS,
  ...MINOR_PAIRS,
  ...EXOTIC_PAIRS,
  ...METAL_PAIRS,
];

export function isValidForexSymbol(symbol: string): boolean {
  return ALL_FOREX_SYMBOLS.includes(normalizeSymbol(symbol));
}

export function getSymbolCategory(
  symbol: string
): "major" | "minor" | "exotic" | "metal" | "unknown" {
  const normalized = normalizeSymbol(symbol);
  if (MAJOR_PAIRS.includes(normalized)) return "major";
  if (MINOR_PAIRS.includes(normalized)) return "minor";
  if (EXOTIC_PAIRS.includes(normalized)) return "exotic";
  if (METAL_PAIRS.includes(normalized)) return "metal";
  return "unknown";
}
