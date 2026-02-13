import { StatCard } from "@/components/dashboard/stat-card";
import {
  TrendingUp,
  Target,
  BarChart3,
  ArrowLeftRight,
  Upload,
  BookOpen,
  Bot,
  ShieldCheck,
  ArrowRight,
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getClosedTradesByUserId } from "@/db/queries/trades";
import { getActiveAccountsByUserId } from "@/db/queries/accounts";
import { getActiveAlerts } from "@/db/queries/insights";
import {
  calculateTradeStats,
  calculateEquityCurve,
  calculateSessionStats,
  toNum,
} from "@/lib/utils/analytics";
import { EquityCurve } from "@/components/analytics/equity-curve";
import { SessionChart } from "@/components/analytics/session-chart";
import { ComplianceAlertBanner } from "@/components/dashboard/compliance-alert-banner";

function MiniSparkline({ data, color }: { data: number[]; color: string }) {
  const max = Math.max(...data) || 1;
  return (
    <div className="flex items-end gap-[2px] h-5">
      {data.map((v, i) => (
        <div
          key={i}
          className="flex-1 rounded-sm"
          style={{
            height: `${(v / max) * 100}%`,
            backgroundColor: color,
            opacity: 0.4 + (i / data.length) * 0.6,
          }}
        />
      ))}
    </div>
  );
}

function SessionHeatStrip({ sessionStats }: { sessionStats: { name: string; pct: number; color: string }[] }) {
  return (
    <div className="flex items-center gap-3">
      {sessionStats.map((s) => (
        <div key={s.name} className="flex items-center gap-1.5">
          <span
            className="h-2 w-2 rounded-sm"
            style={{ backgroundColor: s.color }}
          />
          <span className="text-[10px] text-[var(--text-faint)]">
            {s.name}: {s.pct}%
          </span>
        </div>
      ))}
    </div>
  );
}

function QuickAction({
  icon: Icon,
  label,
  description,
  href,
  accent,
}: {
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
  label: string;
  description: string;
  href: string;
  accent: string;
}) {
  return (
    <Link href={href} className="group cursor-pointer">
      <div className="relative flex items-start gap-4 overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 transition-all duration-200 hover:border-[var(--brand-border)] hover:shadow-[0_2px_12px_-4px_rgba(0,0,0,0.06)]">
        <div className="h-[2px] w-full absolute top-0 left-0" style={{ backgroundColor: accent }} />
        <div
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors duration-150"
          style={{ backgroundColor: `${accent}18` }}
        >
          <Icon className="h-[18px] w-[18px]" style={{ color: accent }} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between">
            <p className="text-[13px] font-semibold text-[var(--text-primary)]">
              {label}
            </p>
            <ArrowRight className="h-3.5 w-3.5 text-[var(--text-faint)] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-[var(--brand-primary)]" />
          </div>
          <p className="mt-0.5 text-[12px] leading-relaxed text-[var(--text-muted)]">
            {description}
          </p>
        </div>
      </div>
    </Link>
  );
}

function RecentTradesEmpty() {
  return (
    <div className="flex flex-col items-center justify-center py-10">
      <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)]">
        <ArrowLeftRight className="h-4 w-4 text-[var(--text-muted)]" />
      </div>
      <p className="mt-3 text-[12.5px] font-medium text-[var(--text-secondary)]">
        No trades yet
      </p>
      <p className="mt-0.5 text-[11.5px] text-[var(--text-faint)]">
        Your recent trades will appear here
      </p>
    </div>
  );
}

interface RecentTrade {
  id: string;
  symbol: string;
  direction: string;
  profitLoss: string | null;
  pips: string | null;
  closedAt: Date | null;
}

function RecentTradesTable({ trades }: { trades: RecentTrade[] }) {
  return (
    <div className="divide-y divide-[var(--border-subtle)]">
      {trades.map((t) => {
        const pnl = toNum(t.profitLoss);
        const pips = toNum(t.pips);
        return (
          <Link
            key={t.id}
            href={`/trades/${t.id}`}
            className="flex items-center justify-between px-5 py-2.5 transition-colors hover:bg-[var(--bg-subtle)]"
          >
            <div className="flex items-center gap-3">
              <span
                className="flex h-6 w-6 items-center justify-center rounded text-[9px] font-bold uppercase"
                style={{
                  backgroundColor: t.direction === "long" ? "var(--color-profit-bg)" : "var(--color-loss-bg)",
                  color: t.direction === "long" ? "var(--color-profit)" : "var(--color-loss)",
                }}
              >
                {t.direction === "long" ? "L" : "S"}
              </span>
              <div>
                <p className="text-[12px] font-semibold text-[var(--text-primary)]">{t.symbol}</p>
                <p className="text-[10px] text-[var(--text-faint)]">
                  {t.closedAt ? new Date(t.closedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : ""}
                </p>
              </div>
            </div>
            <div className="text-right">
              <p
                className="text-[12px] font-semibold"
                style={{ color: pnl >= 0 ? "var(--color-profit)" : "var(--color-loss)" }}
              >
                {pnl >= 0 ? "+" : ""}${pnl.toFixed(2)}
              </p>
              <p className="text-[10px] text-[var(--text-faint)]">
                {pips >= 0 ? "+" : ""}{pips.toFixed(1)} pips
              </p>
            </div>
          </Link>
        );
      })}
    </div>
  );
}

export default async function DashboardPage() {
  let trades: Awaited<ReturnType<typeof getClosedTradesByUserId>> = [];
  let startingBalance = 10000;
  let alerts: Awaited<ReturnType<typeof getActiveAlerts>> = [];

  try {
    const { userId: clerkId } = await auth();
    if (clerkId) {
      const user = await db.query.users.findFirst({
        where: eq(users.clerkId, clerkId),
      });
      if (user) {
        trades = await getClosedTradesByUserId(user.id);
        const accounts = await getActiveAccountsByUserId(user.id);
        if (accounts.length > 0) {
          startingBalance = toNum(accounts[0].initialBalance) || 10000;
        }
        alerts = await getActiveAlerts(user.id, 5);
      }
    }
  } catch {
    // DB not available — show empty state
  }

  const stats = calculateTradeStats(trades);
  const equityCurve = calculateEquityCurve(trades, startingBalance);
  const sessionStats = calculateSessionStats(trades);
  const hasTrades = stats.totalTrades > 0;

  const recentTrades = trades.slice(0, 5).map((t) => ({
    id: t.id,
    symbol: t.symbol,
    direction: t.direction,
    profitLoss: t.profitLoss,
    pips: t.pips,
    closedAt: t.closedAt,
  }));

  // Session percentages for heatstrip
  const totalSessionTrades = sessionStats.reduce((s, ss) => s + ss.tradeCount, 0);
  const sessionHeatData = [
    {
      name: "Asian",
      pct: totalSessionTrades > 0
        ? Math.round(((sessionStats.find((s) => s.session === "asian")?.tradeCount || 0) / totalSessionTrades) * 100)
        : 0,
      color: "var(--session-asian)",
    },
    {
      name: "London",
      pct: totalSessionTrades > 0
        ? Math.round(
            ((sessionStats.filter((s) => ["london", "london_open"].includes(s.session)).reduce((sum, s) => sum + s.tradeCount, 0)) / totalSessionTrades) * 100
          )
        : 0,
      color: "var(--session-london)",
    },
    {
      name: "NY",
      pct: totalSessionTrades > 0
        ? Math.round(((sessionStats.find((s) => s.session === "new_york")?.tradeCount || 0) / totalSessionTrades) * 100)
        : 0,
      color: "var(--session-newyork)",
    },
  ];

  // Mini sparkline: last 8 daily P&L values
  const sparklineData = equityCurve.length > 0
    ? equityCurve.slice(-8).map((p) => Math.max(p.dailyPnl, 0))
    : [0, 0, 0, 0, 0, 0, 0, 0];

  return (
    <div className="space-y-5 animate-fade-up">
      {/* Page header */}
      <div>
        <h1 className="text-[20px] font-bold tracking-tight text-[var(--text-primary)]">
          Dashboard
        </h1>
        <p className="mt-0.5 text-[13px] text-[var(--text-muted)]">
          Overview of your trading performance
        </p>
      </div>

      {/* Compliance alerts */}
      {alerts.length > 0 && (
        <ComplianceAlertBanner
          alerts={alerts.map((a) => ({
            id: a.id,
            severity: a.severity,
            content: a.content,
            account: a.account ? { id: a.account.id, name: a.account.name } : null,
            createdAt: a.createdAt,
          }))}
        />
      )}

      {/* Stat cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total P&L"
          value={hasTrades ? `${stats.totalPnl >= 0 ? "+" : ""}$${stats.totalPnl.toFixed(2)}` : "$0.00"}
          change={hasTrades ? `${stats.wins}W / ${stats.losses}L` : "No trades yet"}
          changeType={hasTrades ? (stats.totalPnl >= 0 ? "positive" : "negative") : "neutral"}
          icon={TrendingUp}
          accent="var(--color-profit)"
          detail={
            <MiniSparkline
              data={sparklineData}
              color="var(--color-profit)"
            />
          }
        />
        <StatCard
          title="Win Rate"
          value={hasTrades ? `${stats.winRate.toFixed(1)}%` : "0%"}
          change={hasTrades ? `PF: ${stats.profitFactor.toFixed(2)}` : "No trades yet"}
          changeType={hasTrades ? (stats.winRate >= 50 ? "positive" : "negative") : "neutral"}
          icon={Target}
          accent="var(--brand-primary)"
        />
        <StatCard
          title="Total Pips"
          value={hasTrades ? stats.totalPips.toFixed(1) : "0"}
          change={hasTrades ? `Avg: ${(stats.totalPips / stats.totalTrades).toFixed(1)} pips/trade` : "No trades yet"}
          changeType={hasTrades ? (stats.totalPips >= 0 ? "positive" : "negative") : "neutral"}
          icon={BarChart3}
          accent="var(--session-london)"
          detail={<SessionHeatStrip sessionStats={sessionHeatData} />}
        />
        <StatCard
          title="Total Trades"
          value={hasTrades ? stats.totalTrades.toString() : "0"}
          change={hasTrades ? `Best: +$${stats.bestTrade.toFixed(2)}` : "No trades yet"}
          changeType={hasTrades ? "positive" : "neutral"}
          icon={ArrowLeftRight}
          accent="var(--session-newyork)"
        />
      </div>

      {/* Two-column layout: equity curve + recent trades */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.5fr,1fr]">
        {/* Equity Curve */}
        <div className="overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)]">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3">
            <h2 className="text-[13px] font-semibold text-[var(--text-primary)]">
              Equity Curve
            </h2>
            <div className="flex items-center gap-1">
              {["1W", "1M", "3M", "All"].map((period) => (
                <button
                  key={period}
                  className={`cursor-pointer rounded-md px-2 py-0.5 text-[10px] font-medium transition-colors duration-150 ${
                    period === "All"
                      ? "bg-[var(--brand-light)] text-[var(--brand-primary)]"
                      : "text-[var(--text-faint)] hover:text-[var(--text-secondary)]"
                  }`}
                >
                  {period}
                </button>
              ))}
            </div>
          </div>
          <div className="p-5">
            <EquityCurve data={equityCurve} />
          </div>
        </div>

        {/* Recent Trades */}
        <div className="overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)]">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3">
            <h2 className="text-[13px] font-semibold text-[var(--text-primary)]">
              Recent Trades
            </h2>
            <Link
              href="/trades"
              className="cursor-pointer text-[11px] font-medium text-[var(--brand-primary)] transition-colors duration-150 hover:text-[var(--brand-primary-hover)]"
            >
              View All
            </Link>
          </div>
          {recentTrades.length > 0 ? (
            <RecentTradesTable trades={recentTrades} />
          ) : (
            <RecentTradesEmpty />
          )}
        </div>
      </div>

      {/* Quick actions — getting started */}
      {!hasTrades && (
        <div>
          <p className="mb-3 text-[11px] font-semibold uppercase tracking-widest text-[var(--text-faint)]">
            Get Started
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <QuickAction
              icon={Upload}
              label="Import Trades"
              description="Upload MT4/MT5 CSV to import your trade history"
              href="/trades/import"
              accent="var(--session-london)"
            />
            <QuickAction
              icon={ShieldCheck}
              label="Set Up Prop Firm"
              description="Configure FTMO, MFF, or other prop firm rules"
              href="/prop-firm"
              accent="var(--color-profit)"
            />
            <QuickAction
              icon={Bot}
              label="Meet AI Coach"
              description="Get AI-powered insights on your trading patterns"
              href="/ai-coach"
              accent="var(--brand-primary)"
            />
            <QuickAction
              icon={BookOpen}
              label="Start Journal"
              description="Log your mindset and emotions alongside trades"
              href="/journal"
              accent="var(--color-info)"
            />
          </div>
        </div>
      )}
    </div>
  );
}
