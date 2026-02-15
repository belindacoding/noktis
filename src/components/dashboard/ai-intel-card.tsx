"use client";

import Link from "next/link";
import { Sun, Crosshair, Moon, Sparkles, RefreshCw, Rocket } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useDashboardIntel } from "@/hooks/use-dashboard-intel";
import type { ForexSession } from "@/lib/utils/forex";

interface AiIntelCardProps {
  totalTrades: number;
  accountId?: string;
}

const SESSION_ICONS: Record<ForexSession, typeof Sun> = {
  asian: Moon,
  london_open: Sun,
  london: Sun,
  overlap: Crosshair,
  new_york: Crosshair,
  off_hours: Moon,
};

const SESSION_LABELS: Record<ForexSession, string> = {
  asian: "Asian Session",
  london_open: "London Open",
  london: "London Session",
  overlap: "London/NY Overlap",
  new_york: "New York Session",
  off_hours: "Markets Closed",
};

export function AiIntelCard({ totalTrades, accountId }: AiIntelCardProps) {
  const { data, isLoading, error, refetch } = useDashboardIntel(accountId);

  // Empty state — not enough trades
  if (totalTrades < 5) {
    return (
      <div className="overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)]">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-3.5 w-3.5 text-[var(--brand-primary)]" />
            <h2 className="text-[13px] font-semibold text-[var(--text-primary)]">
              AI Intelligence
            </h2>
          </div>
        </div>
        <div className="flex flex-col items-center justify-center py-10">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)]">
            <Rocket className="h-4 w-4 text-[var(--text-muted)]" />
          </div>
          <p className="mt-3 text-[13px] font-medium text-[var(--text-secondary)]">
            AI Intelligence unlocks at 5 trades
          </p>
          <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">
            {5 - totalTrades} more trade{5 - totalTrades === 1 ? "" : "s"} to go
          </p>
        </div>
      </div>
    );
  }

  // Loading state
  if (isLoading) {
    return (
      <div className="overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)]">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-3.5 w-3.5 text-[var(--brand-primary)]" />
            <h2 className="text-[13px] font-semibold text-[var(--text-primary)]">
              AI Intelligence
            </h2>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 p-4 md:grid-cols-2">
          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <Skeleton className="h-4 w-4 rounded bg-[var(--bg-subtle)]" />
              <Skeleton className="h-3.5 w-24 bg-[var(--bg-subtle)]" />
            </div>
            <Skeleton className="h-3 w-full bg-[var(--bg-subtle)]" />
            <Skeleton className="h-3 w-4/5 bg-[var(--bg-subtle)]" />
          </div>
          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <Skeleton className="h-4 w-4 rounded bg-[var(--bg-subtle)]" />
              <Skeleton className="h-3.5 w-24 bg-[var(--bg-subtle)]" />
            </div>
            <Skeleton className="h-3 w-full bg-[var(--bg-subtle)]" />
            <Skeleton className="h-3 w-3/5 bg-[var(--bg-subtle)]" />
          </div>
        </div>
      </div>
    );
  }

  // Error state
  if (error || !data) {
    return (
      <div className="overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)]">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-3.5 w-3.5 text-[var(--brand-primary)]" />
            <h2 className="text-[13px] font-semibold text-[var(--text-primary)]">
              AI Intelligence
            </h2>
          </div>
        </div>
        <div className="flex flex-col items-center justify-center py-8">
          <p className="text-[13px] font-medium text-[var(--text-secondary)]">
            Could not load intelligence
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="mt-2 flex items-center gap-1.5 text-[12px] font-medium text-[var(--brand-primary)] transition-colors hover:text-[var(--brand-primary-hover)]"
          >
            <RefreshCw className="h-3 w-3" />
            Retry
          </button>
        </div>
      </div>
    );
  }

  // No briefing generated (< 5 trades in context)
  if (!data.briefing) {
    return null;
  }

  const session = data.session ?? "off_hours";
  const SessionIcon = SESSION_ICONS[session];
  const sessionLabel = SESSION_LABELS[session];
  const isWeekend = session === "off_hours";

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)]">
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-3.5 w-3.5 text-[var(--brand-primary)]" />
          <h2 className="text-[13px] font-semibold text-[var(--text-primary)]">
            AI Intelligence
          </h2>
        </div>
        <Link
          href="/ai-coach/chat"
          className="text-[12px] font-medium text-[var(--brand-primary)] transition-colors hover:text-[var(--brand-primary-hover)]"
        >
          Ask Coach
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 p-4 md:grid-cols-2">
        {/* Daily Briefing */}
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <Sun className="h-4 w-4 text-amber-500" />
            <span className="text-[12px] font-semibold text-[var(--text-primary)]">
              Daily Briefing
            </span>
          </div>
          <p className="text-[12px] leading-relaxed text-[var(--text-secondary)]">
            {data.briefing}
          </p>
        </div>

        {/* Session Nudge */}
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <SessionIcon
              className={`h-4 w-4 ${isWeekend ? "text-[var(--text-muted)]" : "text-[var(--brand-primary)]"}`}
            />
            <span className="text-[12px] font-semibold text-[var(--text-primary)]">
              {sessionLabel}
            </span>
          </div>
          {data.sessionNudge ? (
            <p className="text-[12px] leading-relaxed text-[var(--text-secondary)]">
              {data.sessionNudge}
            </p>
          ) : (
            <p className="text-[12px] leading-relaxed text-[var(--text-muted)]">
              {isWeekend
                ? "Markets are closed. Review your week and recharge."
                : "No session coaching available right now."}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
