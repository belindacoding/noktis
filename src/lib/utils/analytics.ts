import { type InferSelectModel } from "drizzle-orm";
import type { trades } from "@/db/schema";
import { detectSession, getDayOfWeek, normalizeSymbol, getSymbolCategory } from "./forex";

type Trade = InferSelectModel<typeof trades>;

/** Safe string→number for Drizzle decimal fields */
export function toNum(val: string | number | null | undefined): number {
  if (val == null) return 0;
  const n = typeof val === "string" ? parseFloat(val) : val;
  return Number.isFinite(n) ? n : 0;
}

// ── Types ────────────────────────────────────────────────────────

export interface TradeStats {
  totalTrades: number;
  wins: number;
  losses: number;
  winRate: number;
  totalPnl: number;
  totalPips: number;
  avgPnl: number;
  avgRMultiple: number;
  profitFactor: number;
  longestWinStreak: number;
  longestLoseStreak: number;
  bestTrade: number;
  worstTrade: number;
  netPnl: number;
}

export interface EquityPoint {
  date: string;
  balance: number;
  dailyPnl: number;
}

export interface SessionStat {
  session: string;
  tradeCount: number;
  winRate: number;
  totalPnl: number;
  totalPips: number;
  avgDuration: number;
}

export interface PairStat {
  symbol: string;
  category: string;
  tradeCount: number;
  winRate: number;
  totalPnl: number;
  totalPips: number;
  profitFactor: number;
}

export interface DayOfWeekStat {
  day: string;
  tradeCount: number;
  winRate: number;
  totalPnl: number;
  totalPips: number;
}

export interface DaySessionCell {
  day: string;
  session: string;
  tradeCount: number;
  totalPnl: number;
  winRate: number;
}

export interface CalendarDay {
  date: string;
  pnl: number;
  tradeCount: number;
  wins: number;
  losses: number;
}

// ── Helpers ──────────────────────────────────────────────────────

function closedOnly(trades: Trade[]): Trade[] {
  return trades.filter((t) => t.status === "closed");
}

function isWin(t: Trade): boolean {
  return toNum(t.profitLoss) > 0;
}

// ── Core computations ────────────────────────────────────────────

export function calculateTradeStats(rawTrades: Trade[]): TradeStats {
  const trades = closedOnly(rawTrades);
  if (trades.length === 0) {
    return {
      totalTrades: 0, wins: 0, losses: 0, winRate: 0,
      totalPnl: 0, totalPips: 0, avgPnl: 0, avgRMultiple: 0,
      profitFactor: 0, longestWinStreak: 0, longestLoseStreak: 0,
      bestTrade: 0, worstTrade: 0, netPnl: 0,
    };
  }

  const wins = trades.filter(isWin).length;
  const losses = trades.length - wins;
  const totalPnl = trades.reduce((s, t) => s + toNum(t.profitLoss), 0);
  const totalPips = trades.reduce((s, t) => s + toNum(t.pips), 0);
  const totalCommission = trades.reduce((s, t) => s + toNum(t.commission), 0);
  const totalSwap = trades.reduce((s, t) => s + toNum(t.swap), 0);

  const rValues = trades.map((t) => toNum(t.rMultiple)).filter((r) => r !== 0);
  const avgRMultiple = rValues.length > 0
    ? rValues.reduce((s, r) => s + r, 0) / rValues.length
    : 0;

  const grossProfit = trades.filter(isWin).reduce((s, t) => s + toNum(t.profitLoss), 0);
  const grossLoss = Math.abs(
    trades.filter((t) => !isWin(t)).reduce((s, t) => s + toNum(t.profitLoss), 0)
  );
  const profitFactor = grossLoss > 0 ? grossProfit / grossLoss : grossProfit > 0 ? Infinity : 0;

  let longestWinStreak = 0;
  let longestLoseStreak = 0;
  let currentWin = 0;
  let currentLose = 0;
  let bestTrade = -Infinity;
  let worstTrade = Infinity;

  for (const t of trades) {
    const pnl = toNum(t.profitLoss);
    if (pnl > bestTrade) bestTrade = pnl;
    if (pnl < worstTrade) worstTrade = pnl;

    if (pnl > 0) {
      currentWin++;
      currentLose = 0;
      if (currentWin > longestWinStreak) longestWinStreak = currentWin;
    } else {
      currentLose++;
      currentWin = 0;
      if (currentLose > longestLoseStreak) longestLoseStreak = currentLose;
    }
  }

  if (!Number.isFinite(bestTrade)) bestTrade = 0;
  if (!Number.isFinite(worstTrade)) worstTrade = 0;

  return {
    totalTrades: trades.length,
    wins,
    losses,
    winRate: (wins / trades.length) * 100,
    totalPnl,
    totalPips,
    avgPnl: totalPnl / trades.length,
    avgRMultiple,
    profitFactor: Number.isFinite(profitFactor) ? profitFactor : 0,
    longestWinStreak,
    longestLoseStreak,
    bestTrade,
    worstTrade,
    netPnl: totalPnl - totalCommission - totalSwap,
  };
}

export function calculateEquityCurve(
  rawTrades: Trade[],
  startingBalance: number
): EquityPoint[] {
  const trades = closedOnly(rawTrades)
    .filter((t) => t.closedAt)
    .sort((a, b) => new Date(a.closedAt!).getTime() - new Date(b.closedAt!).getTime());

  if (trades.length === 0) return [];

  const dailyMap = new Map<string, number>();
  for (const t of trades) {
    const day = new Date(t.closedAt!).toISOString().slice(0, 10);
    dailyMap.set(day, (dailyMap.get(day) || 0) + toNum(t.profitLoss));
  }

  const sortedDays = [...dailyMap.keys()].sort();
  let balance = startingBalance;
  const points: EquityPoint[] = [];

  for (const day of sortedDays) {
    const dailyPnl = dailyMap.get(day)!;
    balance += dailyPnl;
    points.push({ date: day, balance, dailyPnl });
  }

  return points;
}

export function calculateSessionStats(rawTrades: Trade[]): SessionStat[] {
  const trades = closedOnly(rawTrades);
  const sessionMap = new Map<string, Trade[]>();

  for (const t of trades) {
    const session = t.session || detectSession(new Date(t.openedAt));
    const existing = sessionMap.get(session) || [];
    existing.push(t);
    sessionMap.set(session, existing);
  }

  const sessionOrder = ["asian", "london_open", "london", "overlap", "new_york", "off_hours"];
  const stats: SessionStat[] = [];

  for (const session of sessionOrder) {
    const sessionTrades = sessionMap.get(session) || [];
    if (sessionTrades.length === 0) continue;

    const wins = sessionTrades.filter(isWin).length;
    const totalPnl = sessionTrades.reduce((s, t) => s + toNum(t.profitLoss), 0);
    const totalPips = sessionTrades.reduce((s, t) => s + toNum(t.pips), 0);
    const durations = sessionTrades
      .filter((t) => t.durationMins != null)
      .map((t) => t.durationMins!);
    const avgDuration = durations.length > 0
      ? durations.reduce((s, d) => s + d, 0) / durations.length
      : 0;

    stats.push({
      session,
      tradeCount: sessionTrades.length,
      winRate: (wins / sessionTrades.length) * 100,
      totalPnl,
      totalPips,
      avgDuration,
    });
  }

  return stats;
}

export function calculatePairStats(rawTrades: Trade[]): PairStat[] {
  const trades = closedOnly(rawTrades);
  const pairMap = new Map<string, Trade[]>();

  for (const t of trades) {
    const symbol = normalizeSymbol(t.symbol);
    const existing = pairMap.get(symbol) || [];
    existing.push(t);
    pairMap.set(symbol, existing);
  }

  const stats: PairStat[] = [];

  for (const [symbol, pairTrades] of pairMap) {
    const wins = pairTrades.filter(isWin).length;
    const totalPnl = pairTrades.reduce((s, t) => s + toNum(t.profitLoss), 0);
    const totalPips = pairTrades.reduce((s, t) => s + toNum(t.pips), 0);

    const grossProfit = pairTrades.filter(isWin).reduce((s, t) => s + toNum(t.profitLoss), 0);
    const grossLoss = Math.abs(
      pairTrades.filter((t) => !isWin(t)).reduce((s, t) => s + toNum(t.profitLoss), 0)
    );
    const profitFactor = grossLoss > 0 ? grossProfit / grossLoss : grossProfit > 0 ? Infinity : 0;

    stats.push({
      symbol,
      category: getSymbolCategory(symbol),
      tradeCount: pairTrades.length,
      winRate: (wins / pairTrades.length) * 100,
      totalPnl,
      totalPips,
      profitFactor: Number.isFinite(profitFactor) ? profitFactor : 0,
    });
  }

  return stats.sort((a, b) => b.tradeCount - a.tradeCount);
}

export function calculateDayOfWeekStats(rawTrades: Trade[]): DayOfWeekStat[] {
  const trades = closedOnly(rawTrades);
  const dayMap = new Map<string, Trade[]>();

  for (const t of trades) {
    const day = t.dayOfWeek || getDayOfWeek(new Date(t.openedAt));
    const existing = dayMap.get(day) || [];
    existing.push(t);
    dayMap.set(day, existing);
  }

  const dayOrder = ["monday", "tuesday", "wednesday", "thursday", "friday"];
  const stats: DayOfWeekStat[] = [];

  for (const day of dayOrder) {
    const dayTrades = dayMap.get(day) || [];
    if (dayTrades.length === 0) {
      stats.push({ day, tradeCount: 0, winRate: 0, totalPnl: 0, totalPips: 0 });
      continue;
    }
    const wins = dayTrades.filter(isWin).length;
    const totalPnl = dayTrades.reduce((s, t) => s + toNum(t.profitLoss), 0);
    const totalPips = dayTrades.reduce((s, t) => s + toNum(t.pips), 0);
    stats.push({
      day,
      tradeCount: dayTrades.length,
      winRate: (wins / dayTrades.length) * 100,
      totalPnl,
      totalPips,
    });
  }

  return stats;
}

export function calculateDayOfWeekBySession(rawTrades: Trade[]): DaySessionCell[] {
  const trades = closedOnly(rawTrades);
  const days = ["monday", "tuesday", "wednesday", "thursday", "friday"];
  const sessions = ["asian", "london_open", "london", "overlap", "new_york", "off_hours"];

  const cellMap = new Map<string, Trade[]>();

  for (const t of trades) {
    const day = t.dayOfWeek || getDayOfWeek(new Date(t.openedAt));
    const session = t.session || detectSession(new Date(t.openedAt));
    if (!days.includes(day)) continue;
    const key = `${day}-${session}`;
    const existing = cellMap.get(key) || [];
    existing.push(t);
    cellMap.set(key, existing);
  }

  const cells: DaySessionCell[] = [];
  for (const day of days) {
    for (const session of sessions) {
      const key = `${day}-${session}`;
      const cellTrades = cellMap.get(key) || [];
      const wins = cellTrades.filter(isWin).length;
      const totalPnl = cellTrades.reduce((s, t) => s + toNum(t.profitLoss), 0);
      cells.push({
        day,
        session,
        tradeCount: cellTrades.length,
        totalPnl,
        winRate: cellTrades.length > 0 ? (wins / cellTrades.length) * 100 : 0,
      });
    }
  }

  return cells;
}

export function calculateCalendarData(rawTrades: Trade[]): CalendarDay[] {
  const trades = closedOnly(rawTrades);
  const dayMap = new Map<string, { pnl: number; count: number; wins: number; losses: number }>();

  for (const t of trades) {
    const closeDate = t.closedAt
      ? new Date(t.closedAt).toISOString().slice(0, 10)
      : new Date(t.openedAt).toISOString().slice(0, 10);

    const existing = dayMap.get(closeDate) || { pnl: 0, count: 0, wins: 0, losses: 0 };
    existing.pnl += toNum(t.profitLoss);
    existing.count += 1;
    if (isWin(t)) existing.wins += 1;
    else existing.losses += 1;
    dayMap.set(closeDate, existing);
  }

  return [...dayMap.entries()]
    .map(([date, d]) => ({
      date,
      pnl: d.pnl,
      tradeCount: d.count,
      wins: d.wins,
      losses: d.losses,
    }))
    .sort((a, b) => a.date.localeCompare(b.date));
}
