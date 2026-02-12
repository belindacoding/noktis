import { auth } from "@clerk/nextjs/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getClosedTradesByUserId, getClosedTradesByAccountId } from "@/db/queries/trades";
import { getActiveAccountsByUserId } from "@/db/queries/accounts";
import {
  calculateCalendarData,
  calculateTradeStats,
  calculateDayOfWeekStats,
  toNum,
} from "@/lib/utils/analytics";
import { StatCard } from "@/components/dashboard/stat-card";
import { AnalyticsCard } from "@/components/analytics/analytics-card";
import { CalendarView } from "@/components/analytics/calendar-view";
import { FilterBar } from "@/components/analytics/filter-bar";
import { TrendingUp, Target, BarChart3, Calendar } from "lucide-react";
import { DayBarChart } from "./day-bar-chart";

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function CalendarAnalyticsPage({ searchParams }: PageProps) {
  const resolvedParams = await searchParams;

  const now = new Date();
  const year = typeof resolvedParams.year === "string"
    ? parseInt(resolvedParams.year, 10) || now.getUTCFullYear()
    : now.getUTCFullYear();
  const month = typeof resolvedParams.month === "string"
    ? parseInt(resolvedParams.month, 10) || now.getUTCMonth() + 1
    : now.getUTCMonth() + 1;

  let trades: Awaited<ReturnType<typeof getClosedTradesByUserId>> = [];
  let accountsList: { id: string; name: string }[] = [];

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
        trades = accountId
          ? await getClosedTradesByAccountId(accountId)
          : await getClosedTradesByUserId(user.id);
      }
    }
  } catch {
    // DB not available
  }

  // Filter to current month for stats
  const monthStart = new Date(Date.UTC(year, month - 1, 1));
  const monthEnd = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999));
  const monthTrades = trades.filter((t) => {
    const d = t.closedAt ? new Date(t.closedAt) : new Date(t.openedAt);
    return d >= monthStart && d <= monthEnd;
  });

  const calendarData = calculateCalendarData(trades);
  const monthCalendarData = calendarData.filter((d) => {
    const [y, m] = d.date.split("-").map(Number);
    return y === year && m === month;
  });
  const monthStats = calculateTradeStats(monthTrades);
  const dayStats = calculateDayOfWeekStats(monthTrades);

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Calendar View</h1>
          <p className="mt-1 text-[13.5px] text-[var(--text-muted)]">
            Daily P&L heatmap calendar
          </p>
        </div>
        <FilterBar accounts={accountsList} />
      </div>

      {/* Monthly summary stat cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Monthly P&L"
          value={monthStats.totalTrades > 0 ? `${monthStats.totalPnl >= 0 ? "+" : ""}$${monthStats.totalPnl.toFixed(2)}` : "$0.00"}
          changeType={monthStats.totalPnl >= 0 ? "positive" : "negative"}
          icon={TrendingUp}
          accent="var(--color-profit)"
        />
        <StatCard
          title="Win Rate"
          value={monthStats.totalTrades > 0 ? `${monthStats.winRate.toFixed(1)}%` : "0%"}
          icon={Target}
          accent="var(--brand-primary)"
        />
        <StatCard
          title="Total Pips"
          value={monthStats.totalTrades > 0 ? monthStats.totalPips.toFixed(1) : "0"}
          icon={BarChart3}
          accent="var(--session-london)"
        />
        <StatCard
          title="Trading Days"
          value={monthCalendarData.length.toString()}
          change={monthStats.totalTrades > 0 ? `${monthStats.totalTrades} trades` : undefined}
          icon={Calendar}
          accent="var(--session-newyork)"
        />
      </div>

      {/* Calendar grid */}
      <AnalyticsCard title="P&L Calendar">
        <CalendarView data={calendarData} year={year} month={month} />
      </AnalyticsCard>

      {/* Day-of-week summary */}
      {dayStats.some((d) => d.tradeCount > 0) && (
        <AnalyticsCard title="Day of Week Summary">
          <DayBarChart data={dayStats} />
        </AnalyticsCard>
      )}
    </div>
  );
}
