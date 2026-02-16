import type { EaTrade } from "@/lib/validations/ea-trade";
import {
  calculatePips,
  detectSession,
  getDayOfWeek,
  calculateDuration,
  normalizeSymbol,
  calculateRMultiple,
} from "@/lib/utils/forex";

/**
 * Parse MT4/MT5 datetime string "YYYY.MM.DD HH:MM:SS" to Date
 */
function parseMtDatetime(dateStr: string): Date {
  // Handle both "YYYY.MM.DD HH:MM:SS" and ISO formats
  const normalized = dateStr.replace(/\./g, "-").replace(" ", "T");
  const date = new Date(normalized.includes("T") ? normalized + "Z" : normalized);
  if (isNaN(date.getTime())) {
    throw new Error(`Invalid datetime: ${dateStr}`);
  }
  return date;
}

interface EnrichedTradeRecord {
  symbol: string;
  direction: "long" | "short";
  lotSize: string;
  entryPrice: string;
  exitPrice: string | null;
  stopLoss: string | null;
  takeProfit: string | null;
  pips: string | null;
  profitLoss: string;
  profitLossPct: string | null;
  commission: string;
  swap: string;
  rMultiple: string | null;
  openedAt: Date;
  closedAt: Date | null;
  durationMins: number | null;
  session: string;
  dayOfWeek: string;
  status: "open" | "closed";
  externalId: string;
  importSource: string;
}

/**
 * Enrich a raw EA trade into a record ready for DB insertion.
 * Handles both open and closed trades.
 */
export function enrichEaTrade(raw: EaTrade, initialBalance: number): EnrichedTradeRecord {
  const direction: "long" | "short" = raw.type === "buy" ? "long" : "short";
  const symbol = normalizeSymbol(raw.symbol);
  const openedAt = parseMtDatetime(raw.openTime);
  const isOpen = raw.status === "open" || !raw.closePrice || !raw.closeTime;

  const closedAt = !isOpen && raw.closeTime ? parseMtDatetime(raw.closeTime) : null;

  const pips =
    raw.closePrice != null
      ? calculatePips(symbol, raw.openPrice, raw.closePrice, direction)
      : null;

  const durationMins = closedAt ? calculateDuration(openedAt, closedAt) : null;
  const session = detectSession(openedAt);
  const dayOfWeek = getDayOfWeek(openedAt);

  let rMultiple: number | null = null;
  if (raw.stopLoss && raw.stopLoss > 0 && raw.closePrice) {
    rMultiple = calculateRMultiple({
      entryPrice: raw.openPrice,
      exitPrice: raw.closePrice,
      stopLoss: raw.stopLoss,
      direction,
    });
  }

  const profitLossPct =
    initialBalance > 0 ? (raw.profit / initialBalance) * 100 : null;

  return {
    symbol,
    direction,
    lotSize: raw.lots.toString(),
    entryPrice: raw.openPrice.toString(),
    exitPrice: raw.closePrice != null ? raw.closePrice.toString() : null,
    stopLoss: raw.stopLoss ? raw.stopLoss.toString() : null,
    takeProfit: raw.takeProfit ? raw.takeProfit.toString() : null,
    pips: pips !== null ? pips.toFixed(2) : null,
    profitLoss: raw.profit.toFixed(2),
    profitLossPct: profitLossPct !== null ? profitLossPct.toFixed(4) : null,
    commission: raw.commission.toFixed(2),
    swap: raw.swap.toFixed(2),
    rMultiple: rMultiple !== null ? rMultiple.toFixed(2) : null,
    openedAt,
    closedAt,
    durationMins,
    session,
    dayOfWeek,
    status: isOpen ? "open" : "closed",
    externalId: `${raw.platform}_${raw.ticket}`,
    importSource: `ea_${raw.platform}`,
  };
}
