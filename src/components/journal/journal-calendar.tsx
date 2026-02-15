"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { JournalEntryDialog } from "./journal-entry-dialog";
import { getMoodIcon } from "./mood-icons";
import type { JournalEntry } from "@/types";

interface JournalCalendarProps {
  entries: JournalEntry[];
  year: number;
  month: number;
  tradeCounts: Record<string, number>;
}

const DAY_HEADERS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function getMoodBgClass(mood: number | null | undefined): string {
  switch (mood) {
    case 1: return "bg-[var(--color-loss-bg)]";
    case 2: return "bg-[var(--color-warning-bg)]";
    case 3: return "bg-[var(--bg-subtle)]";
    case 4: return "bg-[var(--color-profit-bg)]";
    case 5: return "bg-[var(--brand-light)]";
    default: return "";
  }
}

function toDateStr(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function getTodayStr(): string {
  const now = new Date();
  return toDateStr(now.getUTCFullYear(), now.getUTCMonth() + 1, now.getUTCDate());
}

export function JournalCalendar({
  entries,
  year,
  month,
  tradeCounts,
}: JournalCalendarProps) {
  const router = useRouter();
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedEntry, setSelectedEntry] = useState<JournalEntry | null>(null);

  const entryMap = new Map(entries.map((e) => [e.date, e]));
  const todayStr = getTodayStr();

  // Calendar math
  const daysInMonth = new Date(year, month, 0).getDate();
  // getDay() returns 0=Sun, we want 0=Mon
  const firstDayOfWeek = (new Date(year, month - 1, 1).getDay() + 6) % 7;
  const totalCells = Math.ceil((firstDayOfWeek + daysInMonth) / 7) * 7;

  function navigateMonth(delta: number) {
    let newMonth = month + delta;
    let newYear = year;
    if (newMonth < 1) {
      newMonth = 12;
      newYear--;
    } else if (newMonth > 12) {
      newMonth = 1;
      newYear++;
    }
    router.push(`/journal?year=${newYear}&month=${newMonth}`);
  }

  function handleDayClick(day: number) {
    const dateStr = toDateStr(year, month, day);
    const entry = entryMap.get(dateStr) ?? null;
    setSelectedDate(dateStr);
    setSelectedEntry(entry);
  }

  function handleDialogClose(open: boolean) {
    if (!open) {
      setSelectedDate(null);
      setSelectedEntry(null);
    }
  }

  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)]">
        {/* Month navigator */}
        <div className="flex shrink-0 items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={() => navigateMonth(-1)}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">
            {MONTH_NAMES[month - 1]} {year}
          </h2>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={() => navigateMonth(1)}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        {/* Calendar grid */}
        <div className="flex min-h-0 flex-1 flex-col p-4">
          {/* Day headers */}
          <div className="mb-2 grid shrink-0 grid-cols-7 gap-1">
            {DAY_HEADERS.map((d) => (
              <div
                key={d}
                className="text-center text-[12px] font-medium text-[var(--text-muted)]"
              >
                {d}
              </div>
            ))}
          </div>

          {/* Day cells */}
          <div className="grid min-h-0 flex-1 auto-rows-fr grid-cols-7 gap-1">
            {Array.from({ length: totalCells }).map((_, idx) => {
              const day = idx - firstDayOfWeek + 1;
              const isCurrentMonth = day >= 1 && day <= daysInMonth;

              if (!isCurrentMonth) {
                return <div key={idx} />;
              }

              const dateStr = toDateStr(year, month, day);
              const entry = entryMap.get(dateStr);
              const trades = tradeCounts[dateStr] ?? 0;
              const isToday = dateStr === todayStr;
              const mood = entry?.moodBefore;
              const { Icon } = getMoodIcon(mood);

              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleDayClick(day)}
                  className={cn(
                    "relative flex cursor-pointer flex-col items-center justify-center rounded-lg transition-all hover:ring-1 hover:ring-[var(--brand-primary)]",
                    entry ? getMoodBgClass(mood) : "hover:bg-[var(--bg-subtle)]",
                    isToday && "ring-2 ring-[var(--brand-primary)]"
                  )}
                >
                  <span
                    className={cn(
                      "text-[13px] font-medium",
                      isToday
                        ? "text-[var(--brand-primary)]"
                        : "text-[var(--text-secondary)]"
                    )}
                  >
                    {day}
                  </span>
                  {entry && mood && (
                    <Icon className="h-4 w-4 text-[var(--text-secondary)]" />
                  )}
                  {!entry && trades > 0 && (
                    <span className="absolute bottom-1 h-1.5 w-1.5 rounded-full bg-[var(--brand-primary)] opacity-50" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Dialog */}
      {selectedDate && (
        <JournalEntryDialog
          open={!!selectedDate}
          onOpenChange={handleDialogClose}
          entry={selectedEntry}
          date={selectedDate}
        />
      )}
    </>
  );
}
