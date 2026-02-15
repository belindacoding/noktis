import type { InferSelectModel } from "drizzle-orm";
import type { trades } from "@/db/schema";
import { getClosedTradesByUserId, getClosedTradesByAccountId } from "@/db/queries/trades";
import { getAccountsByUserId, getAccountById } from "@/db/queries/accounts";
import { getPropFirmAccountsByUserId } from "@/db/queries/accounts";
import {
  calculateTradeStats,
  calculatePairStats,
  calculateSessionStats,
  calculateDayOfWeekStats,
  toNum,
} from "@/lib/utils/analytics";
import { computeAccountCompliance } from "@/lib/utils/compliance";
import { getRedis } from "@/lib/redis";
import { buildMarketContext, formatMarketContextForAI } from "@/lib/market/market-context";
import type { TradingDataSummary } from "./prompts";

type Trade = InferSelectModel<typeof trades>;

const CACHE_TTL_SECONDS = 3600; // 1 hour

export async function buildTradingContext(
  userId: string,
  accountId?: string
): Promise<TradingDataSummary> {
  const cacheKey = `trading_context:${userId}:${accountId ?? "all"}`;
  const redis = getRedis();

  // Check cache
  if (redis) {
    try {
      const cached = await redis.get<TradingDataSummary>(cacheKey);
      if (cached) return cached;
    } catch {
      // Cache miss or error — continue to compute
    }
  }

  // Fetch trades
  let allTrades: Trade[];
  if (accountId) {
    allTrades = await getClosedTradesByAccountId(accountId);
  } else {
    allTrades = await getClosedTradesByUserId(userId);
  }

  // Filter to last 90 days
  const now = Date.now();
  const ninetyDaysAgo = now - 90 * 24 * 60 * 60 * 1000;
  const recentTrades = allTrades.filter(
    (t) => new Date(t.closedAt ?? t.openedAt).getTime() >= ninetyDaysAgo
  );

  // Run analytics
  const stats = calculateTradeStats(recentTrades);
  const pairStats = calculatePairStats(recentTrades);
  const sessionStats = calculateSessionStats(recentTrades);
  const dayStats = calculateDayOfWeekStats(recentTrades);

  // Best/worst pair
  const sortedByPips = [...pairStats].sort((a, b) => b.totalPips - a.totalPips);
  const bestPair = sortedByPips[0] ?? { symbol: "N/A", winRate: 0, totalPips: 0 };
  const worstPair = sortedByPips[sortedByPips.length - 1] ?? { symbol: "N/A", winRate: 0, totalPips: 0 };

  // Session breakdown
  const sessionBreakdown: TradingDataSummary["sessionBreakdown"] = {};
  for (const s of sessionStats) {
    sessionBreakdown[s.session] = {
      trades: s.tradeCount,
      winRate: s.winRate / 100,
      pips: s.totalPips,
    };
  }

  // Day of week breakdown
  const dayOfWeekBreakdown: TradingDataSummary["dayOfWeekBreakdown"] = {};
  for (const d of dayStats) {
    dayOfWeekBreakdown[d.day] = {
      trades: d.tradeCount,
      winRate: d.winRate / 100,
      pips: d.totalPips,
    };
  }

  // Emotion breakdown
  const emotionBreakdown: TradingDataSummary["emotionBreakdown"] = {};
  const emotionGroups = new Map<string, Trade[]>();
  for (const t of recentTrades) {
    const emotion = t.emotionTag ?? "untagged";
    const group = emotionGroups.get(emotion) ?? [];
    group.push(t);
    emotionGroups.set(emotion, group);
  }
  for (const [emotion, trades] of emotionGroups) {
    const wins = trades.filter((t) => toNum(t.profitLoss) > 0).length;
    const totalPnl = trades.reduce((s, t) => s + toNum(t.profitLoss), 0);
    emotionBreakdown[emotion] = {
      trades: trades.length,
      winRate: trades.length > 0 ? wins / trades.length : 0,
      avgPnl: trades.length > 0 ? totalPnl / trades.length : 0,
    };
  }

  // Recent trend: last 7d PnL vs prior 7d
  const sevenDaysAgo = now - 7 * 24 * 60 * 60 * 1000;
  const fourteenDaysAgo = now - 14 * 24 * 60 * 60 * 1000;
  const last7dPnl = recentTrades
    .filter((t) => new Date(t.closedAt ?? t.openedAt).getTime() >= sevenDaysAgo)
    .reduce((s, t) => s + toNum(t.profitLoss), 0);
  const prior7dPnl = recentTrades
    .filter((t) => {
      const time = new Date(t.closedAt ?? t.openedAt).getTime();
      return time >= fourteenDaysAgo && time < sevenDaysAgo;
    })
    .reduce((s, t) => s + toNum(t.profitLoss), 0);

  let recentTrend: TradingDataSummary["recentTrend"] = "stable";
  if (last7dPnl > prior7dPnl * 1.1) recentTrend = "improving";
  else if (last7dPnl < prior7dPnl * 0.9) recentTrend = "declining";

  // Largest win/loss
  let largestWin = { pips: 0, pair: "N/A", date: "N/A" };
  let largestLoss = { pips: 0, pair: "N/A", date: "N/A" };
  for (const t of recentTrades) {
    const pips = toNum(t.pips);
    const date = (t.closedAt ?? t.openedAt).toString().slice(0, 10);
    if (pips > largestWin.pips) {
      largestWin = { pips, pair: t.symbol, date };
    }
    if (pips < largestLoss.pips) {
      largestLoss = { pips, pair: t.symbol, date };
    }
  }

  // Avg hold time
  const durations = recentTrades
    .filter((t) => t.durationMins != null)
    .map((t) => t.durationMins!);
  const avgHoldTime =
    durations.length > 0
      ? Math.round(durations.reduce((s, d) => s + d, 0) / durations.length)
      : 0;

  // Avg trades per day
  const uniqueDates = new Set(
    recentTrades.map((t) =>
      new Date(t.closedAt ?? t.openedAt).toISOString().slice(0, 10)
    )
  );
  const avgTradesPerDay =
    uniqueDates.size > 0
      ? Math.round((recentTrades.length / uniqueDates.size) * 10) / 10
      : 0;

  // Account type
  let accountType = "All Accounts";
  if (accountId) {
    const account = await getAccountById(accountId);
    if (account) {
      accountType = `${account.name} (${account.accountType})`;
    }
  }

  // Prop firm status
  let propFirmStatus: TradingDataSummary["propFirmStatus"];
  if (accountId) {
    const account = await getAccountById(accountId);
    if (
      account &&
      (account.accountType === "prop_challenge" || account.accountType === "prop_funded")
    ) {
      try {
        const result = await computeAccountCompliance(account);
        propFirmStatus = {
          dailyLossUsedPct: result.compliance.dailyLossUsedPct,
          totalLossUsedPct: result.compliance.totalLossUsedPct,
          profitTargetReachedPct: result.compliance.profitTargetReachedPct,
          daysRemaining: result.compliance.daysRemaining,
          isCompliant: result.compliance.isCompliant,
        };
      } catch {
        // Skip compliance if computation fails
      }
    }
  } else {
    // Check first prop firm account for summary
    const propAccounts = await getPropFirmAccountsByUserId(userId);
    if (propAccounts.length > 0) {
      try {
        const result = await computeAccountCompliance(propAccounts[0]);
        propFirmStatus = {
          dailyLossUsedPct: result.compliance.dailyLossUsedPct,
          totalLossUsedPct: result.compliance.totalLossUsedPct,
          profitTargetReachedPct: result.compliance.profitTargetReachedPct,
          daysRemaining: result.compliance.daysRemaining,
          isCompliant: result.compliance.isCompliant,
        };
      } catch {
        // Skip compliance if computation fails
      }
    }
  }

  // Fetch market context (non-blocking — graceful degradation)
  let marketContextStr: string | undefined;
  try {
    const marketCtx = await buildMarketContext(userId);
    if (
      marketCtx.prices.length > 0 ||
      marketCtx.upcomingEvents.length > 0 ||
      marketCtx.recentEvents.length > 0
    ) {
      marketContextStr = formatMarketContextForAI(marketCtx);
    }
  } catch {
    // Market data unavailable — continue without it
  }

  const summary: TradingDataSummary = {
    period: "Last 90 days",
    accountType,
    totalTrades: stats.totalTrades,
    winRate: stats.winRate / 100,
    totalPnl: stats.totalPnl,
    totalPips: stats.totalPips,
    avgRMultiple: stats.avgRMultiple,
    bestPair: {
      symbol: bestPair.symbol,
      winRate: bestPair.winRate / 100,
      pips: bestPair.totalPips,
    },
    worstPair: {
      symbol: worstPair.symbol,
      winRate: worstPair.winRate / 100,
      pips: worstPair.totalPips,
    },
    sessionBreakdown,
    dayOfWeekBreakdown,
    emotionBreakdown,
    recentTrend,
    avgTradesPerDay,
    avgHoldTime,
    longestWinStreak: stats.longestWinStreak,
    longestLoseStreak: stats.longestLoseStreak,
    largestWin,
    largestLoss,
    propFirmStatus,
    marketContext: marketContextStr,
  };

  // Cache result
  if (redis) {
    try {
      await redis.set(cacheKey, summary, { ex: CACHE_TTL_SECONDS });
    } catch {
      // Cache write failure is non-critical
    }
  }

  return summary;
}
