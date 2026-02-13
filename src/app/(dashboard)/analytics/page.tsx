import { auth } from "@clerk/nextjs/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getClosedTradesByUserId, getClosedTradesByAccountId } from "@/db/queries/trades";
import { getActiveAccountsByUserId } from "@/db/queries/accounts";
import {
  calculateTradeStats,
  calculateEquityCurve,
  calculateSessionStats,
  calculatePairStats,
  calculateDayOfWeekBySession,
  toNum,
} from "@/lib/utils/analytics";
import { StatCard } from "@/components/dashboard/stat-card";
import { AnalyticsCard } from "@/components/analytics/analytics-card";
import { EquityCurve } from "@/components/analytics/equity-curve";
import { SessionChart } from "@/components/analytics/session-chart";
import { PairBreakdown } from "@/components/analytics/pair-breakdown";
import { DayHeatmap } from "@/components/analytics/day-heatmap";
import { FilterBar } from "@/components/analytics/filter-bar";
import { getDateRangeFromParams } from "@/lib/utils/date-range";
import {
  TrendingUp,
  Target,
  BarChart3,
  ArrowLeftRight,
  Award,
  Flame,
} from "lucide-react";

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function AnalyticsPage({ searchParams }: PageProps) {
  const resolvedParams = await searchParams;
  let trades: Awaited<ReturnType<typeof getClosedTradesByUserId>> = [];
  let accountsList: { id: string; name: string }[] = [];
  let startingBalance = 10000;

  try {
    const { userId: clerkId } = await auth();
    if (clerkId) {
      const user = await db.query.users.findFirst({
        where: eq(users.clerkId, clerkId),
      });
      if (user) {
        const accounts = await getActiveAccountsByUserId(user.id);
        accountsList = accounts.map((a) => ({ id: a.id, name: a.name }));

        const accountId = typeof resolvedParams.accountId === "string" ? resolvedParams.accountId : null;
        if (accountId) {
          trades = await getClosedTradesByAccountId(accountId);
          const acct = accounts.find((a) => a.id === accountId);
          if (acct) startingBalance = toNum(acct.initialBalance) || 10000;
        } else {
          trades = await getClosedTradesByUserId(user.id);
          if (accounts.length > 0) startingBalance = toNum(accounts[0].initialBalance) || 10000;
        }
      }
    }
  } catch {
    // DB not available
  }

  // Apply date filter
  const { from } = getDateRangeFromParams(resolvedParams);
  const filteredTrades = from
    ? trades.filter((t) => new Date(t.openedAt) >= from)
    : trades;

  const stats = calculateTradeStats(filteredTrades);
  const equityCurve = calculateEquityCurve(filteredTrades, startingBalance);
  const sessionStats = calculateSessionStats(filteredTrades);
  const pairStats = calculatePairStats(filteredTrades);
  const daySessionData = calculateDayOfWeekBySession(filteredTrades);
  const hasTrades = stats.totalTrades > 0;

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Analytics</h1>
          <p className="mt-1 text-[13.5px] text-[var(--text-muted)]">
            Deep dive into your trading performance
          </p>
        </div>
        <FilterBar accounts={accountsList} />
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard
          title="Total P&L"
          value={hasTrades ? `${stats.totalPnl >= 0 ? "+" : ""}$${stats.totalPnl.toFixed(2)}` : "$0.00"}
          changeType={stats.totalPnl >= 0 ? "positive" : "negative"}
          icon={TrendingUp}
          accent="var(--color-profit)"
        />
        <StatCard
          title="Win Rate"
          value={hasTrades ? `${stats.winRate.toFixed(1)}%` : "0%"}
          changeType={stats.winRate >= 50 ? "positive" : "neutral"}
          icon={Target}
          accent="var(--brand-primary)"
        />
        <StatCard
          title="Profit Factor"
          value={hasTrades ? stats.profitFactor.toFixed(2) : "0.00"}
          changeType={stats.profitFactor >= 1 ? "positive" : "negative"}
          icon={BarChart3}
          accent="var(--session-london)"
        />
        <StatCard
          title="Total Trades"
          value={stats.totalTrades.toString()}
          change={hasTrades ? `${stats.wins}W / ${stats.losses}L` : undefined}
          icon={ArrowLeftRight}
          accent="var(--session-newyork)"
        />
        <StatCard
          title="Best Trade"
          value={hasTrades ? `+$${stats.bestTrade.toFixed(2)}` : "$0.00"}
          changeType="positive"
          icon={Award}
          accent="var(--color-profit)"
        />
        <StatCard
          title="Win Streak"
          value={stats.longestWinStreak.toString()}
          change={hasTrades ? `Lose: ${stats.longestLoseStreak}` : undefined}
          icon={Flame}
          accent="var(--session-overlap)"
        />
      </div>

      {/* Charts row 1: Equity + Sessions */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.5fr,1fr]">
        <AnalyticsCard title="Equity Curve">
          <EquityCurve data={equityCurve} height={280} />
        </AnalyticsCard>
        <AnalyticsCard title="Session Performance">
          <SessionChart data={sessionStats} height={280} />
        </AnalyticsCard>
      </div>

      {/* Charts row 2: Pairs + Heatmap */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <AnalyticsCard title="Pair Performance">
          <PairBreakdown data={pairStats} showTable={false} />
        </AnalyticsCard>
        <AnalyticsCard title="Day x Session Heatmap">
          <DayHeatmap data={daySessionData} />
        </AnalyticsCard>
      </div>
    </div>
  );
}
