"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sparkles, Loader2 } from "lucide-react";
import { useGenerateInsights } from "@/hooks/use-insights";

export function InsightsActions() {
  const [selectedType, setSelectedType] = useState<"weekly" | "patterns">("weekly");
  const generateInsights = useGenerateInsights();

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)] p-0.5">
        <button
          onClick={() => setSelectedType("weekly")}
          className={`rounded-md px-3 py-1.5 text-[12px] font-medium transition-colors ${
            selectedType === "weekly"
              ? "bg-[var(--bg-card)] text-[var(--text-primary)] shadow-sm"
              : "text-[var(--text-muted)] hover:text-[var(--text-secondary)]"
          }`}
        >
          Weekly Summary
        </button>
        <button
          onClick={() => setSelectedType("patterns")}
          className={`rounded-md px-3 py-1.5 text-[12px] font-medium transition-colors ${
            selectedType === "patterns"
              ? "bg-[var(--bg-card)] text-[var(--text-primary)] shadow-sm"
              : "text-[var(--text-muted)] hover:text-[var(--text-secondary)]"
          }`}
        >
          Pattern Detection
        </button>
      </div>

      <Button
        onClick={() => generateInsights.mutate({ type: selectedType })}
        disabled={generateInsights.isPending}
        className="gap-2 bg-[var(--brand-primary)] text-white hover:bg-[var(--brand-primary-hover)]"
        size="sm"
      >
        {generateInsights.isPending ? (
          <Loader2 className="size-3.5 animate-spin" />
        ) : (
          <Sparkles className="size-3.5" />
        )}
        Generate Insights
      </Button>
    </div>
  );
}
