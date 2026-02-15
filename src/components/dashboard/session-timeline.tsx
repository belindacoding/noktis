"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

interface SessionTimelineProps {
  isWeekend: boolean;
}

const PRIMARY_SESSIONS = [
  { id: "asian", label: "Asian", shortLabel: "Asia", start: 0, end: 8, color: "var(--session-asian)" },
  { id: "london", label: "London", shortLabel: "Ldn", start: 8, end: 16, color: "var(--session-london)" },
  { id: "new_york", label: "New York", shortLabel: "NY", start: 13, end: 21, color: "var(--session-newyork)" },
  { id: "off_hours", label: "Off Hours", shortLabel: "Off", start: 21, end: 24, color: "var(--text-muted)" },
] as const;

const OVERLAP_SESSIONS = [
  { id: "london_open", label: "London Open", shortLabel: "Ldn Open", start: 7, end: 9, color: "var(--session-london)" },
  { id: "overlap", label: "Overlap", shortLabel: "Overlap", start: 12, end: 16, color: "var(--session-overlap)" },
] as const;

const HOUR_MARKERS = [0, 4, 8, 12, 16, 20];

function getUtcNowPosition(): number {
  const now = new Date();
  return (now.getUTCHours() + now.getUTCMinutes() / 60) / 24 * 100;
}

function SessionBlock({
  session,
}: {
  session: (typeof PRIMARY_SESSIONS)[number] | (typeof OVERLAP_SESSIONS)[number];
}) {
  const left = (session.start / 24) * 100;
  const width = ((session.end - session.start) / 24) * 100;

  return (
    <div
      className="absolute top-0 bottom-0 flex items-center justify-center overflow-hidden rounded-[4px] border"
      style={{
        left: `${left}%`,
        width: `${width}%`,
        backgroundColor: `color-mix(in srgb, ${session.color} 15%, transparent)`,
        borderColor: `color-mix(in srgb, ${session.color} 40%, transparent)`,
      }}
    >
      <span
        className="hidden text-[10px] font-medium sm:block"
        style={{ color: session.color }}
      >
        {session.label}
      </span>
      <span
        className="block text-[9px] font-medium sm:hidden"
        style={{ color: session.color }}
      >
        {session.shortLabel}
      </span>
    </div>
  );
}

export function SessionTimeline({ isWeekend }: SessionTimelineProps) {
  const [nowPosition, setNowPosition] = useState<number | null>(null);

  useEffect(() => {
    if (isWeekend) return;

    setNowPosition(getUtcNowPosition());

    const interval = setInterval(() => {
      setNowPosition(getUtcNowPosition());
    }, 60_000);

    return () => clearInterval(interval);
  }, [isWeekend]);

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)]">
      <div className="px-5 py-3">
        <h2 className="text-[13px] font-semibold text-[var(--text-primary)]">
          Market Sessions
        </h2>
      </div>

      <div className="relative px-5 pb-4">
        {/* Weekend overlay */}
        {isWeekend && (
          <div className="absolute inset-0 z-10 flex items-center justify-center rounded-lg">
            <span className="text-[13px] font-semibold text-[var(--text-muted)]">
              Market Closed
            </span>
          </div>
        )}

        <div className={cn("space-y-1", isWeekend && "opacity-30")}>
          {/* Primary sessions lane */}
          <div className="relative h-5">
            {PRIMARY_SESSIONS.map((s) => (
              <SessionBlock key={s.id} session={s} />
            ))}
          </div>

          {/* Overlap sessions lane */}
          <div className="relative h-5">
            {OVERLAP_SESSIONS.map((s) => (
              <SessionBlock key={s.id} session={s} />
            ))}
          </div>
        </div>

        {/* NOW marker — client-only to avoid hydration mismatch */}
        {nowPosition !== null && !isWeekend && (
          <div
            className="absolute top-0 bottom-4 z-20 flex flex-col items-center"
            style={{ left: `calc(${nowPosition}% + 20px - 1px)` }}
          >
            <span className="mb-0.5 text-[9px] font-bold uppercase text-[var(--brand-primary)]">
              NOW
            </span>
            <div className="h-1.5 w-1.5 rounded-full bg-[var(--brand-primary)]" />
            <div className="w-[2px] flex-1 bg-[var(--brand-primary)]" />
          </div>
        )}

        {/* Hour markers */}
        <div className={cn("relative mt-1.5 h-4", isWeekend && "opacity-30")}>
          {HOUR_MARKERS.map((hour) => (
            <span
              key={hour}
              className="absolute text-[10px] text-[var(--text-muted)]"
              style={{
                left: `${(hour / 24) * 100}%`,
                transform: "translateX(-50%)",
              }}
            >
              {hour.toString().padStart(2, "0")}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
