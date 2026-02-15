"use client";

import { Loader2, CheckCircle2, Database } from "lucide-react";

interface ToolInvocationIndicatorProps {
  toolName: string;
  state: "call" | "partial-call" | "result";
}

const TOOL_LABELS: Record<string, string> = {
  getTradesByDateRange: "Fetching trades...",
  getTradeStats: "Calculating statistics...",
  getSessionBreakdown: "Analyzing sessions...",
  getPairBreakdown: "Analyzing pairs...",
  getOpenPositions: "Checking open positions...",
  getAccountInfo: "Loading account info...",
  getComplianceStatus: "Checking compliance...",
  getActiveAlerts: "Checking alerts...",
  tagTradeEmotion: "Tagging trade...",
  tagTradeSetup: "Updating setup tags...",
  addTradeNotes: "Adding notes...",
  createJournalEntry: "Creating journal entry...",
  createCustomInsight: "Saving insight...",
  suggestFollowUps: "Preparing suggestions...",
};

export function ToolInvocationIndicator({
  toolName,
  state,
}: ToolInvocationIndicatorProps) {
  // Don't show the suggestFollowUps tool indicator
  if (toolName === "suggestFollowUps") return null;

  const label =
    TOOL_LABELS[toolName] ?? "Processing...";
  const isDone = state === "result";

  return (
    <div className="flex items-center gap-2 rounded-lg bg-[var(--bg-subtle)] px-3 py-1.5 text-[12px] text-[var(--text-muted)] w-fit">
      <Database className="size-3 shrink-0" />
      <span>{isDone ? label.replace("...", "") + " done" : label}</span>
      {isDone ? (
        <CheckCircle2 className="size-3 shrink-0 text-emerald-500" />
      ) : (
        <Loader2 className="size-3 shrink-0 animate-spin text-[var(--brand-primary)]" />
      )}
    </div>
  );
}
