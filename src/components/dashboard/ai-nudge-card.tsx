"use client";

import Link from "next/link";
import { Bot } from "lucide-react";
import { InsightCard } from "@/components/ai/insight-card";
import type { AiInsight } from "@/types";

interface AiNudgeCardProps {
  insights: AiInsight[];
}

export function AiNudgeCard({ insights }: AiNudgeCardProps) {
  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)]">
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3">
        <h2 className="text-[13px] font-semibold text-[var(--text-primary)]">
          AI Coach
        </h2>
        {insights.length > 0 && (
          <Link
            href="/ai-coach"
            className="text-[11px] font-medium text-[var(--brand-primary)] transition-colors hover:text-[var(--brand-primary-hover)]"
          >
            View all
          </Link>
        )}
      </div>

      <div className="p-4">
        {insights.length > 0 ? (
          <div className="space-y-3">
            {insights.map((insight) => (
              <InsightCard key={insight.id} insight={insight} />
            ))}
          </div>
        ) : (
          <Link
            href="/ai-coach/chat"
            className="group flex items-center gap-3 rounded-lg border border-dashed border-[var(--border-default)] px-4 py-5 transition-colors hover:border-[var(--brand-border)] hover:bg-[var(--bg-subtle)]"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--brand-light)] transition-colors">
              <Bot className="h-[18px] w-[18px] text-[var(--brand-primary)]" />
            </div>
            <div>
              <p className="text-[13px] font-semibold text-[var(--text-primary)]">
                Ask your AI coach
              </p>
              <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                Get personalized trading insights and advice
              </p>
            </div>
          </Link>
        )}
      </div>
    </div>
  );
}
