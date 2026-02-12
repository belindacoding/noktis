"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";
import { scaleLinear } from "d3-scale";
import { max, min } from "d3-array";
import type { CalendarDay } from "@/lib/utils/analytics";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { CHART_TOOLTIP_STYLE } from "@/lib/chart-config";

interface CalendarViewProps {
  data: CalendarDay[];
  year: number;
  month: number;
}

const WEEKDAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function getDaysInMonth(year: number, month: number): Date[] {
  const days: Date[] = [];
  const date = new Date(Date.UTC(year, month - 1, 1));
  while (date.getUTCMonth() === month - 1) {
    days.push(new Date(date));
    date.setUTCDate(date.getUTCDate() + 1);
  }
  return days;
}

function getStartPadding(year: number, month: number): number {
  const dayOfWeek = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  return dayOfWeek === 0 ? 6 : dayOfWeek - 1;
}

export function CalendarView({ data, year, month }: CalendarViewProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const navigate = useCallback(
    (newYear: number, newMonth: number) => {
      const params = new URLSearchParams(searchParams.toString());
      params.set("year", newYear.toString());
      params.set("month", newMonth.toString());
      router.push(`?${params.toString()}`);
    },
    [router, searchParams]
  );

  const goToPrevMonth = () => {
    if (month === 1) navigate(year - 1, 12);
    else navigate(year, month - 1);
  };

  const goToNextMonth = () => {
    if (month === 12) navigate(year + 1, 1);
    else navigate(year, month + 1);
  };

  const dataMap = new Map(data.map((d) => [d.date, d]));
  const days = getDaysInMonth(year, month);
  const startPad = getStartPadding(year, month);

  const pnlValues = data.map((d) => d.pnl).filter((v) => v !== 0);
  const maxPnl = max(pnlValues) ?? 100;
  const minPnl = min(pnlValues) ?? -100;
  const absMax = Math.max(Math.abs(minPnl), Math.abs(maxPnl));

  const colorScale = scaleLinear<string>()
    .domain([-absMax, 0, absMax])
    .range(["var(--color-loss)", "var(--bg-subtle)", "var(--color-profit)"])
    .clamp(true);

  const monthName = new Date(Date.UTC(year, month - 1, 1)).toLocaleString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

  return (
    <div>
      {/* Month navigation */}
      <div className="mb-4 flex items-center justify-between">
        <button
          onClick={goToPrevMonth}
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-default)] text-[var(--text-muted)] transition-colors hover:border-[var(--brand-border)] hover:text-[var(--text-primary)]"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">
          {monthName}
        </h3>
        <button
          onClick={goToNextMonth}
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-default)] text-[var(--text-muted)] transition-colors hover:border-[var(--brand-border)] hover:text-[var(--text-primary)]"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Weekday headers */}
      <div className="grid grid-cols-7 gap-1 mb-1">
        {WEEKDAY_LABELS.map((label) => (
          <div
            key={label}
            className="py-1.5 text-center text-[10px] font-semibold uppercase tracking-wider text-[var(--text-faint)]"
          >
            {label}
          </div>
        ))}
      </div>

      {/* Calendar grid */}
      <div className="grid grid-cols-7 gap-1">
        {/* Padding cells for start of month */}
        {Array.from({ length: startPad }).map((_, i) => (
          <div key={`pad-${i}`} className="aspect-square" />
        ))}

        {days.map((date) => {
          const dateStr = date.toISOString().slice(0, 10);
          const dayData = dataMap.get(dateStr);
          const dayOfWeek = date.getUTCDay();
          const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

          return (
            <div
              key={dateStr}
              className="group relative flex aspect-square flex-col items-center justify-center rounded-lg border border-transparent transition-colors"
              style={{
                backgroundColor: dayData
                  ? colorScale(dayData.pnl)
                  : isWeekend
                    ? "var(--bg-subtle)"
                    : "transparent",
                opacity: dayData ? 0.3 + Math.min(Math.abs(dayData.pnl) / absMax, 0.7) : isWeekend ? 0.4 : 1,
                borderColor: dayData ? "var(--border-subtle)" : "transparent",
              }}
            >
              <span
                className={`text-[11px] font-medium ${
                  isWeekend ? "text-[var(--text-faint)]" : "text-[var(--text-secondary)]"
                }`}
              >
                {date.getUTCDate()}
              </span>
              {dayData && (
                <span
                  className="text-[9px] font-semibold"
                  style={{
                    color: dayData.pnl >= 0 ? "var(--color-profit)" : "var(--color-loss)",
                  }}
                >
                  {dayData.pnl >= 0 ? "+" : ""}${Math.abs(dayData.pnl) >= 1000 ? `${(dayData.pnl / 1000).toFixed(1)}k` : dayData.pnl.toFixed(0)}
                </span>
              )}

              {/* Hover tooltip */}
              {dayData && (
                <div
                  className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 hidden -translate-x-1/2 group-hover:block"
                  style={CHART_TOOLTIP_STYLE}
                >
                  <p className="mb-1 whitespace-nowrap text-[11px] font-medium text-[var(--text-muted)]">
                    {dateStr}
                  </p>
                  <p className="whitespace-nowrap text-[12px] font-semibold text-[var(--text-primary)]">
                    {dayData.pnl >= 0 ? "+" : ""}${dayData.pnl.toFixed(2)}
                  </p>
                  <p className="whitespace-nowrap text-[10px] text-[var(--text-muted)]">
                    {dayData.tradeCount} trades &middot; {dayData.wins}W / {dayData.losses}L
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
