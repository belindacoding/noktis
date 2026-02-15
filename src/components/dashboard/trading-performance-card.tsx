import Link from "next/link";
import { Flame, Snowflake, BarChart3 } from "lucide-react";
import { SESSION_COLORS, SESSION_LABELS } from "@/lib/chart-config";

interface TradingPerformanceCardProps {
  currentStreak: { type: "win" | "loss" | "none"; count: number };
  bestPair: { symbol: string; totalPnl: number; winRate: number; tradeCount: number } | null;
  bestSession: { session: string; totalPnl: number; winRate: number; tradeCount: number } | null;
  weekComparison: { thisWeekPnl: number; lastWeekPnl: number; thisWeekTrades: number; lastWeekTrades: number };
  totalTrades: number;
}

function formatPnl(value: number): string {
  const prefix = value >= 0 ? "+" : "";
  return `${prefix}$${Math.abs(value).toFixed(2)}`;
}

export function TradingPerformanceCard({
  currentStreak,
  bestPair,
  bestSession,
  weekComparison,
  totalTrades,
}: TradingPerformanceCardProps) {
  if (totalTrades === 0) {
    return (
      <div className="overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)]">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3">
          <h2 className="text-[13px] font-semibold text-[var(--text-primary)]">
            Performance
          </h2>
        </div>
        <div className="flex flex-col items-center justify-center py-10">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)]">
            <BarChart3 className="h-4 w-4 text-[var(--text-muted)]" />
          </div>
          <p className="mt-3 text-[13px] font-medium text-[var(--text-secondary)]">
            Start trading
          </p>
          <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">
            Performance insights will appear here
          </p>
        </div>
      </div>
    );
  }

  const weekDiff = weekComparison.thisWeekPnl - weekComparison.lastWeekPnl;
  const weekUp = weekDiff >= 0;

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)]">
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3">
        <h2 className="text-[13px] font-semibold text-[var(--text-primary)]">
          Performance
        </h2>
        <Link
          href="/analytics"
          className="text-[12px] font-medium text-[var(--brand-primary)] transition-colors hover:text-[var(--brand-primary-hover)]"
        >
          Analytics &rarr;
        </Link>
      </div>

      <div className="divide-y divide-[var(--border-subtle)]">
        {/* Streak */}
        <div className="flex items-center justify-between px-5 py-2.5">
          <div className="flex items-center gap-2.5">
            {currentStreak.type === "win" ? (
              <Flame className="h-4 w-4 text-[var(--color-profit)]" />
            ) : currentStreak.type === "loss" ? (
              <Snowflake className="h-4 w-4 text-[var(--color-loss)]" />
            ) : (
              <Flame className="h-4 w-4 text-[var(--text-muted)]" />
            )}
            <span className="text-[12px] text-[var(--text-secondary)]">
              Streak
            </span>
          </div>
          <span
            className="text-[12px] font-semibold"
            style={{
              color:
                currentStreak.type === "win"
                  ? "var(--color-profit)"
                  : currentStreak.type === "loss"
                    ? "var(--color-loss)"
                    : "var(--text-muted)",
            }}
          >
            {currentStreak.type === "none"
              ? "No streak"
              : `${currentStreak.count}${currentStreak.type === "win" ? "W" : "L"} streak`}
          </span>
        </div>

        {/* Best Pair */}
        <div className="flex items-center justify-between px-5 py-2.5">
          <span className="text-[12px] text-[var(--text-secondary)]">
            Best Pair
          </span>
          {bestPair ? (
            <div className="flex items-center gap-2">
              <span className="text-[12px] font-semibold text-[var(--text-primary)]">
                {bestPair.symbol}
              </span>
              <span
                className="text-[11px] font-medium"
                style={{ color: bestPair.totalPnl >= 0 ? "var(--color-profit)" : "var(--color-loss)" }}
              >
                {formatPnl(bestPair.totalPnl)}
              </span>
              <span className="text-[10px] text-[var(--text-muted)]">
                {bestPair.winRate.toFixed(0)}% WR
              </span>
            </div>
          ) : (
            <span className="text-[11px] text-[var(--text-muted)]">
              Trade 3+ pairs to unlock
            </span>
          )}
        </div>

        {/* Best Session */}
        <div className="flex items-center justify-between px-5 py-2.5">
          <span className="text-[12px] text-[var(--text-secondary)]">
            Best Session
          </span>
          {bestSession ? (
            <div className="flex items-center gap-2">
              <span
                className="inline-block h-2 w-2 rounded-full"
                style={{ backgroundColor: SESSION_COLORS[bestSession.session] || "var(--text-muted)" }}
              />
              <span className="text-[12px] font-semibold text-[var(--text-primary)]">
                {SESSION_LABELS[bestSession.session] || bestSession.session}
              </span>
              <span
                className="text-[11px] font-medium"
                style={{ color: bestSession.totalPnl >= 0 ? "var(--color-profit)" : "var(--color-loss)" }}
              >
                {formatPnl(bestSession.totalPnl)}
              </span>
              <span className="text-[10px] text-[var(--text-muted)]">
                {bestSession.winRate.toFixed(0)}% WR
              </span>
            </div>
          ) : (
            <span className="text-[11px] text-[var(--text-muted)]">
              Trade 3+ sessions to unlock
            </span>
          )}
        </div>

        {/* Week vs Week */}
        <div className="flex items-center justify-between px-5 py-2.5">
          <span className="text-[12px] text-[var(--text-secondary)]">
            This Week
          </span>
          <div className="flex items-center gap-1.5">
            <span
              className="text-[12px] font-semibold"
              style={{
                color: weekComparison.thisWeekPnl >= 0 ? "var(--color-profit)" : "var(--color-loss)",
              }}
            >
              {formatPnl(weekComparison.thisWeekPnl)}
            </span>
            <span className="text-[11px] text-[var(--text-muted)]">
              {weekUp ? "\u2191" : "\u2193"}{" "}
              {formatPnl(weekDiff)} vs last week
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
