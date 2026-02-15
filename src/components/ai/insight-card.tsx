"use client";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Check, X, AlertCircle, TrendingUp, Lightbulb, ShieldAlert } from "lucide-react";
import { useUpdateInsight } from "@/hooks/use-insights";
import type { AiInsight } from "@/types";

interface InsightCardProps {
  insight: AiInsight;
}

const SEVERITY_CONFIG = {
  critical: {
    dot: "bg-[var(--color-loss)]",
    border: "border-[var(--color-loss-border)]",
    bg: "bg-[var(--color-loss-bg)]",
  },
  warning: {
    dot: "bg-[var(--color-warning)]",
    border: "border-[var(--color-warning-border)]",
    bg: "bg-[var(--color-warning-bg)]",
  },
  info: {
    dot: "bg-[var(--color-info)]",
    border: "border-[var(--color-info-border)]",
    bg: "bg-[var(--color-info-bg)]",
  },
  positive: {
    dot: "bg-[var(--color-profit)]",
    border: "border-[var(--color-profit-border)]",
    bg: "bg-[var(--color-profit-bg)]",
  },
};

const TYPE_ICON = {
  pattern: TrendingUp,
  alert: AlertCircle,
  suggestion: Lightbulb,
  positive: TrendingUp,
  weekly_summary: Lightbulb,
  behavioral: ShieldAlert,
};

function timeAgo(date: Date | string): string {
  const now = Date.now();
  const then = new Date(date).getTime();
  const diffMs = now - then;
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function InsightCard({ insight }: InsightCardProps) {
  const updateInsight = useUpdateInsight();
  const severity = (insight.severity as keyof typeof SEVERITY_CONFIG) ?? "info";
  const config = SEVERITY_CONFIG[severity] ?? SEVERITY_CONFIG.info;
  const Icon = TYPE_ICON[insight.type as keyof typeof TYPE_ICON] ?? Lightbulb;

  return (
    <div
      className={cn(
        "rounded-xl border p-4 transition-colors",
        "border-[var(--border-default)] bg-[var(--bg-card)]",
        insight.isRead && "opacity-70"
      )}
    >
      <div className="flex items-start gap-3">
        <div
          className={cn(
            "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg",
            config.bg
          )}
        >
          <Icon className="size-4" style={{ color: `var(--color-${severity === "positive" ? "profit" : severity === "critical" ? "loss" : severity === "warning" ? "warning" : "info"})` }} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className={cn("size-2 shrink-0 rounded-full", config.dot)} />
            <h3 className="text-[13.5px] font-semibold text-[var(--text-primary)] leading-tight">
              {insight.title}
            </h3>
          </div>

          <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--text-secondary)]">
            {insight.content}
          </p>

          <div className="mt-3 flex items-center gap-2">
            {insight.category && (
              <span className="rounded-md border border-[var(--border-default)] bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] font-semibold uppercase tracking-widest text-[var(--text-muted)]">
                {insight.category}
              </span>
            )}
            <span className="text-[12px] text-[var(--text-muted)]">
              {timeAgo(insight.createdAt)}
            </span>

            <div className="ml-auto flex items-center gap-1">
              {!insight.isRead && (
                <Button
                  variant="ghost"
                  size="icon-xs"
                  onClick={() =>
                    updateInsight.mutate({
                      insightId: insight.id,
                      action: "read",
                    })
                  }
                  title="Mark as read"
                >
                  <Check className="size-3.5" />
                </Button>
              )}
              {!insight.isDismissed && (
                <Button
                  variant="ghost"
                  size="icon-xs"
                  onClick={() =>
                    updateInsight.mutate({
                      insightId: insight.id,
                      action: "dismiss",
                    })
                  }
                  title="Dismiss"
                >
                  <X className="size-3.5" />
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
