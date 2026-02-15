"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { MOOD_OPTIONS } from "./mood-icons";
import type { JournalEntry } from "@/types";

interface JournalEntryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  entry: JournalEntry | null;
  date: string;
}

const BIAS_OPTIONS = [
  { value: "bullish", label: "Bullish" },
  { value: "bearish", label: "Bearish" },
  { value: "neutral", label: "Neutral" },
] as const;

function formatDateLabel(dateStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function MoodSelector({
  value,
  onChange,
}: {
  value: number | null;
  onChange: (v: number) => void;
}) {
  return (
    <div className="grid grid-cols-5 gap-3">
      {MOOD_OPTIONS.map((mood) => {
        const selected = value === mood.value;
        return (
          <button
            key={mood.value}
            type="button"
            onClick={() => onChange(mood.value)}
            className={cn(
              "group flex cursor-pointer flex-col items-center gap-2.5 rounded-lg border py-4 transition-all",
              selected
                ? "border-[var(--brand-primary)] bg-[var(--brand-light)]"
                : "border-[var(--border-default)] bg-[var(--bg-input)] hover:border-[var(--brand-border)] hover:bg-[var(--bg-card-hover)]"
            )}
          >
            <mood.Icon
              className={cn(
                "h-7 w-7 transition-colors",
                selected
                  ? "text-[var(--brand-primary)]"
                  : "text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]"
              )}
            />
            <span
              className={cn(
                "text-[11px] font-semibold transition-colors",
                selected
                  ? "text-[var(--brand-primary)]"
                  : "text-[var(--text-muted)] group-hover:text-[var(--text-primary)]"
              )}
            >
              {mood.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

const inputClass =
  "w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-input)] px-4 py-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--brand-primary)] focus:outline-none";

const pillClass = {
  base: "cursor-pointer rounded-lg border py-3 text-center text-sm font-semibold transition-all",
  selected:
    "border-[var(--brand-primary)] bg-[var(--brand-light)] text-[var(--brand-primary)]",
  unselected:
    "border-[var(--border-default)] bg-[var(--bg-input)] text-[var(--text-secondary)] hover:border-[var(--brand-border)] hover:text-[var(--text-primary)]",
};

export function JournalEntryDialog({
  open,
  onOpenChange,
  entry,
  date,
}: JournalEntryDialogProps) {
  const router = useRouter();
  const [isSaving, setIsSaving] = useState(false);

  const [moodBefore, setMoodBefore] = useState<number | null>(
    entry?.moodBefore ?? null
  );
  const [moodAfter, setMoodAfter] = useState<number | null>(
    entry?.moodAfter ?? null
  );
  const [marketBias, setMarketBias] = useState<string | null>(
    entry?.marketBias ?? null
  );
  const [watchlist, setWatchlist] = useState(
    entry?.watchlist?.join(", ") ?? ""
  );
  const [tradingPlan, setTradingPlan] = useState(entry?.tradingPlan ?? "");
  const [reflection, setReflection] = useState(entry?.reflection ?? "");
  const [lessonsLearned, setLessonsLearned] = useState(
    entry?.lessonsLearned ?? ""
  );
  const [rulesFollowed, setRulesFollowed] = useState<boolean | null>(
    entry?.rulesFollowed ?? null
  );
  const [rulesBroken, setRulesBroken] = useState(
    entry?.rulesBroken?.join(", ") ?? ""
  );

  async function handleSave() {
    setIsSaving(true);

    const payload: Record<string, unknown> = { date };
    if (moodBefore !== null) payload.moodBefore = moodBefore;
    if (moodAfter !== null) payload.moodAfter = moodAfter;
    if (marketBias) payload.marketBias = marketBias;
    if (watchlist.trim()) {
      payload.watchlist = watchlist
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
    }
    if (tradingPlan.trim()) payload.tradingPlan = tradingPlan.trim();
    if (reflection.trim()) payload.reflection = reflection.trim();
    if (lessonsLearned.trim())
      payload.lessonsLearned = lessonsLearned.trim();
    if (rulesFollowed !== null) payload.rulesFollowed = rulesFollowed;
    if (rulesFollowed === false && rulesBroken.trim()) {
      payload.rulesBroken = rulesBroken
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
    }

    try {
      const isEdit = !!entry;
      const res = await fetch("/api/journal", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          isEdit ? { id: entry.id, ...payload } : payload
        ),
      });

      if (!res.ok) {
        const json = await res.json();
        throw new Error(json.error ?? "Failed to save");
      }

      toast.success(isEdit ? "Entry updated" : "Entry created");
      router.refresh();
      onOpenChange(false);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to save entry"
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          "flex max-h-[85vh] flex-col gap-0 overflow-hidden rounded-xl border-[var(--border-default)] bg-[var(--bg-card)] p-0 shadow-none",
          "sm:max-w-[600px]"
        )}
      >
        {/* ─── Header ─── */}
        <div className="shrink-0 border-b border-[var(--border-default)] px-8 pt-8 pb-6">
          <DialogHeader className="gap-1.5">
            <DialogTitle className="text-xl font-bold tracking-tight text-[var(--text-primary)]">
              {entry ? "Edit Entry" : "New Entry"}
            </DialogTitle>
            <p className="text-sm text-[var(--text-secondary)]">
              {formatDateLabel(date)}
            </p>
          </DialogHeader>
        </div>

        {/* ─── Scrollable Body ─── */}
        <div className="flex-1 overflow-y-auto">
          {/* Pre-Market */}
          <div className="px-8 pt-8 pb-8">
            <div className="mb-7 flex items-center gap-3">
              <span className="text-[11px] font-bold uppercase tracking-widest text-[var(--text-secondary)]">
                Pre-Market
              </span>
              <div className="h-px flex-1 bg-[var(--border-default)]" />
            </div>

            <div className="space-y-8">
              {/* Mood Before */}
              <div>
                <label className="mb-4 block text-sm font-semibold text-[var(--text-primary)]">
                  How are you feeling?
                </label>
                <MoodSelector value={moodBefore} onChange={setMoodBefore} />
              </div>

              {/* Market Bias */}
              <div>
                <label className="mb-4 block text-sm font-semibold text-[var(--text-primary)]">
                  Market Bias
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {BIAS_OPTIONS.map((bias) => {
                    const selected = marketBias === bias.value;
                    return (
                      <button
                        key={bias.value}
                        type="button"
                        onClick={() => setMarketBias(bias.value)}
                        className={cn(
                          pillClass.base,
                          selected
                            ? pillClass.selected
                            : pillClass.unselected
                        )}
                      >
                        {bias.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Watchlist */}
              <div>
                <label className="mb-4 block text-sm font-semibold text-[var(--text-primary)]">
                  Watchlist
                </label>
                <input
                  type="text"
                  value={watchlist}
                  onChange={(e) => setWatchlist(e.target.value)}
                  placeholder="EURUSD, GBPJPY, XAUUSD..."
                  className={inputClass}
                />
              </div>

              {/* Trading Plan */}
              <div>
                <label className="mb-4 block text-sm font-semibold text-[var(--text-primary)]">
                  Trading Plan
                </label>
                <textarea
                  value={tradingPlan}
                  onChange={(e) => setTradingPlan(e.target.value)}
                  placeholder="What setups are you looking for today?"
                  rows={3}
                  maxLength={1000}
                  className={cn(inputClass, "resize-none leading-relaxed")}
                />
              </div>
            </div>
          </div>

          {/* Post-Market */}
          <div className="border-t border-[var(--border-default)] px-8 pt-8 pb-8">
            <div className="mb-7 flex items-center gap-3">
              <span className="text-[11px] font-bold uppercase tracking-widest text-[var(--text-secondary)]">
                Post-Market
              </span>
              <div className="h-px flex-1 bg-[var(--border-default)]" />
            </div>

            <div className="space-y-8">
              {/* Reflection */}
              <div>
                <label className="mb-4 block text-sm font-semibold text-[var(--text-primary)]">
                  Reflection
                </label>
                <textarea
                  value={reflection}
                  onChange={(e) => setReflection(e.target.value)}
                  placeholder="How did the session go? What went well or poorly?"
                  rows={3}
                  maxLength={2000}
                  className={cn(inputClass, "resize-none leading-relaxed")}
                />
              </div>

              {/* Lessons Learned */}
              <div>
                <label className="mb-4 block text-sm font-semibold text-[var(--text-primary)]">
                  Lessons Learned
                </label>
                <textarea
                  value={lessonsLearned}
                  onChange={(e) => setLessonsLearned(e.target.value)}
                  placeholder="Key takeaways from today's trading..."
                  rows={2}
                  maxLength={2000}
                  className={cn(inputClass, "resize-none leading-relaxed")}
                />
              </div>

              {/* Mood After */}
              <div>
                <label className="mb-4 block text-sm font-semibold text-[var(--text-primary)]">
                  Mood After Trading
                </label>
                <MoodSelector value={moodAfter} onChange={setMoodAfter} />
              </div>

              {/* Rules Followed */}
              <div>
                <label className="mb-4 block text-sm font-semibold text-[var(--text-primary)]">
                  Rules Followed?
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { value: true, label: "Yes" },
                    { value: false, label: "No" },
                  ].map((opt) => {
                    const selected = rulesFollowed === opt.value;
                    return (
                      <button
                        key={String(opt.value)}
                        type="button"
                        onClick={() => setRulesFollowed(opt.value)}
                        className={cn(
                          pillClass.base,
                          selected
                            ? pillClass.selected
                            : pillClass.unselected
                        )}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Rules Broken (conditional) */}
              {rulesFollowed === false && (
                <div>
                  <label className="mb-4 block text-sm font-semibold text-[var(--text-primary)]">
                    Rules Broken
                  </label>
                  <input
                    type="text"
                    value={rulesBroken}
                    onChange={(e) => setRulesBroken(e.target.value)}
                    placeholder="e.g. Moved stop loss, Revenge traded..."
                    className={inputClass}
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ─── Footer ─── */}
        <div className="shrink-0 border-t border-[var(--border-default)] bg-[var(--bg-card)] px-8 py-5">
          <div className="flex items-center justify-end gap-3">
            <Button
              variant="ghost"
              onClick={() => onOpenChange(false)}
              className="text-[var(--text-secondary)]"
            >
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={isSaving} className="min-w-[100px]">
              {isSaving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                "Save Entry"
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
