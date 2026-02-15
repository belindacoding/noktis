"use client";

import { useState, useCallback } from "react";
import { scaleLinear } from "d3-scale";
import { max, min } from "d3-array";
import type { DaySessionCell } from "@/lib/utils/analytics";
import { SESSION_LABELS, DAY_LABELS, CHART_TOOLTIP_STYLE } from "@/lib/chart-config";

interface DayHeatmapProps {
  data: DaySessionCell[];
}

const DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday"] as const;
const SESSIONS = ["asian", "london_open", "london", "overlap", "new_york", "off_hours"] as const;

const CELL_W = 56;
const CELL_H = 32;
const LABEL_LEFT = 64;
const LABEL_TOP = 24;
const GAP = 2;

export function DayHeatmap({ data }: DayHeatmapProps) {
  const [hoveredCell, setHoveredCell] = useState<DaySessionCell | null>(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  const cellMap = new Map(data.map((c) => [`${c.day}-${c.session}`, c]));
  const pnlValues = data.map((c) => c.totalPnl).filter((v) => v !== 0);
  const maxPnl = max(pnlValues) ?? 100;
  const minPnl = min(pnlValues) ?? -100;

  const colorScale = scaleLinear<string>()
    .domain([minPnl, 0, maxPnl])
    .range(["var(--color-loss)", "var(--bg-subtle)", "var(--color-profit)"])
    .clamp(true);

  const svgWidth = LABEL_LEFT + DAYS.length * (CELL_W + GAP);
  const svgHeight = LABEL_TOP + SESSIONS.length * (CELL_H + GAP);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    const rect = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
    setMousePos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  }, []);

  if (data.length === 0) {
    return (
      <div className="flex h-[200px] items-center justify-center text-[13.5px] text-[var(--text-muted)]">
        No data yet
      </div>
    );
  }

  return (
    <div className="relative overflow-x-auto">
      <svg
        width="100%"
        viewBox={`0 0 ${svgWidth} ${svgHeight}`}
        className="overflow-visible"
        onMouseMove={handleMouseMove}
      >
        {/* Day labels (top) */}
        {DAYS.map((day, i) => (
          <text
            key={day}
            x={LABEL_LEFT + i * (CELL_W + GAP) + CELL_W / 2}
            y={LABEL_TOP - 8}
            textAnchor="middle"
            className="fill-[var(--text-faint)]"
            style={{ fontSize: 10, fontFamily: "var(--font-sans)" }}
          >
            {DAY_LABELS[day]}
          </text>
        ))}

        {/* Session labels (left) */}
        {SESSIONS.map((session, j) => (
          <text
            key={session}
            x={LABEL_LEFT - 6}
            y={LABEL_TOP + j * (CELL_H + GAP) + CELL_H / 2 + 3}
            textAnchor="end"
            className="fill-[var(--text-faint)]"
            style={{ fontSize: 10, fontFamily: "var(--font-sans)" }}
          >
            {SESSION_LABELS[session]}
          </text>
        ))}

        {/* Cells */}
        {DAYS.map((day, i) =>
          SESSIONS.map((session, j) => {
            const cell = cellMap.get(`${day}-${session}`);
            const pnl = cell?.totalPnl ?? 0;
            const count = cell?.tradeCount ?? 0;

            return (
              <g key={`${day}-${session}`}>
                <rect
                  x={LABEL_LEFT + i * (CELL_W + GAP)}
                  y={LABEL_TOP + j * (CELL_H + GAP)}
                  width={CELL_W}
                  height={CELL_H}
                  rx={6}
                  fill={count > 0 ? colorScale(pnl) : "var(--bg-subtle)"}
                  fillOpacity={count > 0 ? 0.3 + Math.min(count / 10, 0.7) : 0.3}
                  className="cursor-pointer transition-opacity duration-150"
                  onMouseEnter={() => cell && setHoveredCell(cell)}
                  onMouseLeave={() => setHoveredCell(null)}
                />
                {count > 0 && (
                  <text
                    x={LABEL_LEFT + i * (CELL_W + GAP) + CELL_W / 2}
                    y={LABEL_TOP + j * (CELL_H + GAP) + CELL_H / 2 + 4}
                    textAnchor="middle"
                    className="fill-[var(--text-secondary)] pointer-events-none"
                    style={{ fontSize: 10, fontFamily: "var(--font-sans)", fontWeight: 600 }}
                  >
                    {pnl >= 0 ? "+" : ""}${pnl.toFixed(0)}
                  </text>
                )}
              </g>
            );
          })
        )}
      </svg>

      {/* Hover tooltip */}
      {hoveredCell && (
        <div
          className="pointer-events-none absolute z-10"
          style={{
            ...CHART_TOOLTIP_STYLE,
            left: mousePos.x + 12,
            top: mousePos.y - 8,
          }}
        >
          <p className="mb-1 text-[11px] font-medium text-[var(--text-muted)]">
            {DAY_LABELS[hoveredCell.day]} / {SESSION_LABELS[hoveredCell.session]}
          </p>
          <div className="space-y-0.5">
            <p className="text-[12px] font-semibold text-[var(--text-primary)]">
              P&L: {hoveredCell.totalPnl >= 0 ? "+" : ""}${hoveredCell.totalPnl.toFixed(2)}
            </p>
            <p className="text-[11px] text-[var(--text-muted)]">
              {hoveredCell.tradeCount} trades &middot; {hoveredCell.winRate.toFixed(0)}% win rate
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
