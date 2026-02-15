"use client";

import { useState } from "react";
import Link from "next/link";
import { BookOpen, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { MOOD_OPTIONS, getMoodIcon } from "@/components/journal/mood-icons";
import type { JournalEntry } from "@/types";

interface JournalPromptCardProps {
  journalEntry: JournalEntry | null | undefined;
}

export function JournalPromptCard({
  journalEntry: initialEntry,
}: JournalPromptCardProps) {
  const [entry, setEntry] = useState(initialEntry ?? null);
  const [selectedMood, setSelectedMood] = useState<number | null>(null);
  const [reflection, setReflection] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  async function handleSave() {
    if (!selectedMood) return;
    setIsSaving(true);

    try {
      const today = new Date().toISOString().slice(0, 10);
      const res = await fetch("/api/journal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date: today,
          moodBefore: selectedMood,
          reflection: reflection.trim() || undefined,
        }),
      });

      if (res.ok) {
        const json = await res.json();
        setEntry(json.data);
      }
    } catch {
      // Silently fail — user can try again
    } finally {
      setIsSaving(false);
    }
  }

  const entryMood = getMoodIcon(entry?.moodBefore);

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)]">
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3">
        <h2 className="text-[13px] font-semibold text-[var(--text-primary)]">
          Daily Journal
        </h2>
        <Link
          href="/journal"
          className="text-[12px] font-medium text-[var(--brand-primary)] transition-colors hover:text-[var(--brand-primary-hover)]"
        >
          {entry ? "Edit" : "Full Journal"}
        </Link>
      </div>

      <div className="p-4">
        {entry ? (
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-subtle)]">
              <entryMood.Icon className="h-5 w-5 text-[var(--text-secondary)]" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[12px] font-semibold text-[var(--text-primary)]">
                Feeling {entryMood.label.toLowerCase()}
              </p>
              {entry.reflection && (
                <p className="mt-1 text-[12px] leading-relaxed text-[var(--text-secondary)]">
                  {entry.reflection.length > 80
                    ? `${entry.reflection.slice(0, 80)}...`
                    : entry.reflection}
                </p>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-[var(--text-muted)]" />
              <p className="text-[12px] font-medium text-[var(--text-secondary)]">
                How are you feeling today?
              </p>
            </div>

            {/* Mood selector */}
            <div className="flex gap-2">
              {MOOD_OPTIONS.map((mood) => (
                <button
                  key={mood.value}
                  type="button"
                  onClick={() => setSelectedMood(mood.value)}
                  className={cn(
                    "flex flex-1 cursor-pointer flex-col items-center gap-1.5 rounded-lg border px-2 py-2 transition-all",
                    selectedMood === mood.value
                      ? "border-[var(--brand-primary)] bg-[var(--brand-light)]"
                      : "border-[var(--border-default)] hover:border-[var(--brand-border)] hover:bg-[var(--bg-subtle)]"
                  )}
                >
                  <mood.Icon
                    className={cn(
                      "h-4.5 w-4.5",
                      selectedMood === mood.value
                        ? "text-[var(--brand-primary)]"
                        : "text-[var(--text-muted)]"
                    )}
                  />
                  <span
                    className={cn(
                      "text-[10px] font-medium",
                      selectedMood === mood.value
                        ? "text-[var(--brand-primary)]"
                        : "text-[var(--text-muted)]"
                    )}
                  >
                    {mood.label}
                  </span>
                </button>
              ))}
            </div>

            {/* Reflection textarea */}
            <textarea
              value={reflection}
              onChange={(e) => setReflection(e.target.value)}
              placeholder="Quick reflection (optional)..."
              rows={2}
              maxLength={500}
              className="w-full resize-none rounded-lg border border-[var(--border-default)] bg-[var(--bg-input)] px-3 py-2 text-[12px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--brand-primary)] focus:outline-none"
            />

            {/* Save button */}
            <Button
              size="sm"
              onClick={handleSave}
              disabled={!selectedMood || isSaving}
              className="w-full"
            >
              {isSaving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                "Save"
              )}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
