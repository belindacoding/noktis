"use client";

import { useState } from "react";
import { JournalEntryDialog } from "./journal-entry-dialog";
import { getMoodIcon } from "./mood-icons";
import type { JournalEntry } from "@/types";

interface JournalEntriesListProps {
  entries: JournalEntry[];
  tradeCounts: Record<string, number>;
}

function formatEntryDate(dateStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export function JournalEntriesList({
  entries,
  tradeCounts,
}: JournalEntriesListProps) {
  const [selectedEntry, setSelectedEntry] = useState<JournalEntry | null>(
    null
  );

  return (
    <>
      <div className="divide-y divide-[var(--border-subtle)]">
        {entries.map((entry) => {
          const trades = tradeCounts[entry.date] ?? 0;
          const { Icon } = getMoodIcon(entry.moodBefore);
          const excerpt = entry.reflection
            ? entry.reflection.length > 100
              ? `${entry.reflection.slice(0, 100)}...`
              : entry.reflection
            : entry.tradingPlan
              ? entry.tradingPlan.length > 100
                ? `${entry.tradingPlan.slice(0, 100)}...`
                : entry.tradingPlan
              : null;

          return (
            <button
              key={entry.id}
              type="button"
              onClick={() => setSelectedEntry(entry)}
              className="flex w-full cursor-pointer items-center gap-3 px-5 py-3 text-left transition-colors hover:bg-[var(--bg-subtle)]"
            >
              {/* Mood icon */}
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-subtle)]">
                <Icon className="h-4 w-4 text-[var(--text-secondary)]" />
              </div>

              {/* Date + excerpt */}
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold text-[var(--text-primary)]">
                  {formatEntryDate(entry.date)}
                </p>
                {excerpt && (
                  <p className="mt-0.5 truncate text-[12px] text-[var(--text-muted)]">
                    {excerpt}
                  </p>
                )}
              </div>

              {/* Trade count badge */}
              {trades > 0 && (
                <span className="shrink-0 rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-muted)]">
                  {trades} trade{trades !== 1 ? "s" : ""}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {selectedEntry && (
        <JournalEntryDialog
          open={!!selectedEntry}
          onOpenChange={(open) => {
            if (!open) setSelectedEntry(null);
          }}
          entry={selectedEntry}
          date={selectedEntry.date}
        />
      )}
    </>
  );
}
