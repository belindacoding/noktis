"use client";

import { CHART_TOOLTIP_STYLE } from "@/lib/chart-config";

interface TooltipRow {
  label: string;
  value: string;
  color?: string;
}

interface ChartTooltipProps {
  active?: boolean;
  label?: string;
  rows?: TooltipRow[];
}

export function ChartTooltip({ active, label, rows }: ChartTooltipProps) {
  if (!active || !rows?.length) return null;

  return (
    <div style={CHART_TOOLTIP_STYLE}>
      {label && (
        <p className="mb-1.5 text-[11px] font-medium text-[var(--text-muted)]">
          {label}
        </p>
      )}
      <div className="space-y-1">
        {rows.map((row) => (
          <div key={row.label} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
              {row.color && (
                <span
                  className="inline-block h-2 w-2 rounded-sm"
                  style={{ backgroundColor: row.color }}
                />
              )}
              {row.label}
            </span>
            <span className="text-[12px] font-semibold text-[var(--text-primary)]">
              {row.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
