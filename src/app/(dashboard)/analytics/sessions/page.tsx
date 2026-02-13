import { auth } from "@clerk/nextjs/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getClosedTradesByUserId, getClosedTradesByAccountId } from "@/db/queries/trades";
import { getActiveAccountsByUserId } from "@/db/queries/accounts";
import { calculateSessionStats } from "@/lib/utils/analytics";
import { StatCard } from "@/components/dashboard/stat-card";
import { AnalyticsCard } from "@/components/analytics/analytics-card";
import { SessionChart } from "@/components/analytics/session-chart";
import { FilterBar } from "@/components/analytics/filter-bar";
import { getDateRangeFromParams } from "@/lib/utils/date-range";
import { SESSION_LABELS, SESSION_COLORS } from "@/lib/chart-config";
import { Clock } from "lucide-react";

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function formatDuration(mins: number): string {
  if (mins < 60) return `${Math.round(mins)}m`;
  const h = Math.floor(mins / 60);
  const m = Math.round(mins % 60);
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export default async function SessionsAnalyticsPage({ searchParams }: PageProps) {
  const resolvedParams = await searchParams;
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

  const { from } = getDateRangeFromParams(resolvedParams);
  const filteredTrades = from
    ? trades.filter((t) => new Date(t.openedAt) >= from)
    : trades;

  const sessionStats = calculateSessionStats(filteredTrades);

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Session Analysis</h1>
          <p className="mt-1 text-[13.5px] text-[var(--text-muted)]">
            Performance breakdown by trading session
          </p>
        </div>
        <FilterBar accounts={accountsList} />
      </div>

      {sessionStats.length > 0 ? (
        <>
          {/* Session stat cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            {sessionStats.map((s) => (
              <StatCard
                key={s.session}
                title={SESSION_LABELS[s.session] || s.session}
                value={`$${s.totalPnl.toFixed(2)}`}
                change={`${s.tradeCount} trades · ${s.winRate.toFixed(0)}%`}
                changeType={s.totalPnl >= 0 ? "positive" : "negative"}
                accent={SESSION_COLORS[s.session] || "var(--text-faint)"}
              />
            ))}
          </div>

          {/* Full-width session chart */}
          <AnalyticsCard title="Session Performance">
            <SessionChart data={sessionStats} height={360} />
          </AnalyticsCard>

          {/* Session details table */}
          <AnalyticsCard title="Session Details">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)]">
                    <th className="pb-2 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-faint)]">Session</th>
                    <th className="pb-2 text-right text-[10px] font-semibold uppercase tracking-wider text-[var(--text-faint)]">Trades</th>
                    <th className="pb-2 text-right text-[10px] font-semibold uppercase tracking-wider text-[var(--text-faint)]">Win Rate</th>
                    <th className="pb-2 text-right text-[10px] font-semibold uppercase tracking-wider text-[var(--text-faint)]">P&L</th>
                    <th className="pb-2 text-right text-[10px] font-semibold uppercase tracking-wider text-[var(--text-faint)]">Pips</th>
                    <th className="pb-2 text-right text-[10px] font-semibold uppercase tracking-wider text-[var(--text-faint)]">Avg Duration</th>
                  </tr>
                </thead>
                <tbody>
                  {sessionStats.map((s) => (
                    <tr key={s.session} className="border-b border-[var(--border-subtle)] last:border-0">
                      <td className="py-2.5">
                        <div className="flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 rounded-sm"
                            style={{ backgroundColor: SESSION_COLORS[s.session] || "var(--text-faint)" }}
                          />
                          <span className="text-[12px] font-semibold text-[var(--text-primary)]">
                            {SESSION_LABELS[s.session] || s.session}
                          </span>
                        </div>
                      </td>
                      <td className="py-2.5 text-right text-[12px] text-[var(--text-secondary)]">
                        {s.tradeCount}
                      </td>
                      <td className="py-2.5 text-right text-[12px] text-[var(--text-secondary)]">
                        {s.winRate.toFixed(1)}%
                      </td>
                      <td
                        className="py-2.5 text-right text-[12px] font-medium"
                        style={{ color: s.totalPnl >= 0 ? "var(--color-profit)" : "var(--color-loss)" }}
                      >
                        {s.totalPnl >= 0 ? "+" : ""}${s.totalPnl.toFixed(2)}
                      </td>
                      <td className="py-2.5 text-right text-[12px] text-[var(--text-secondary)]">
                        {s.totalPips.toFixed(1)}
                      </td>
                      <td className="py-2.5 text-right text-[12px] text-[var(--text-secondary)]">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3 text-[var(--text-faint)]" />
                          {formatDuration(s.avgDuration)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </AnalyticsCard>
        </>
      ) : (
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-7">
          <div className="flex h-[400px] items-center justify-center text-[13.5px] text-[var(--text-muted)]">
            No session data yet. Import trades to see session performance.
          </div>
        </div>
      )}
    </div>
  );
}
