"use client";

import { InsightCard } from "@/components/ai/insight-card";
import { InsightsActions } from "@/components/ai/insights-actions";
import { useInsights } from "@/hooks/use-insights";
import { Sparkles } from "lucide-react";
import type { AiInsight } from "@/types";

interface InsightsListProps {
  initialInsights: AiInsight[];
}

export function InsightsList({ initialInsights }: InsightsListProps) {
  const { data: insights } = useInsights();

  // Use server data as fallback until client data loads
  const displayInsights = insights ?? initialInsights;
  const activeInsights = displayInsights.filter((i) => !i.isDismissed);

  return (
    <>
      <InsightsActions />

      {activeInsights.length === 0 ? (
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-7">
          <div className="flex flex-col items-center justify-center gap-4 py-12">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-[var(--brand-light)] border border-[var(--brand-border)]">
              <Sparkles className="size-5 text-[var(--brand-primary)]" />
            </div>
            <div className="text-center">
              <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">
                No insights yet
              </h3>
              <p className="mt-1 max-w-sm text-[13px] text-[var(--text-muted)]">
                Click &quot;Generate Insights&quot; to analyze your trading data and get
                personalized AI-powered recommendations.
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {activeInsights.map((insight) => (
            <InsightCard key={insight.id} insight={insight} />
          ))}
        </div>
      )}
    </>
  );
}
