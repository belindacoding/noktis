"use client";

import { useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Cell,
} from "recharts";
import type { SessionStat } from "@/lib/utils/analytics";
import { CHART_COLORS, CHART_AXIS_STYLE, SESSION_COLORS, SESSION_LABELS } from "@/lib/chart-config";
import { ChartTooltip } from "./chart-tooltip";
import { MetricToggle, type MetricKey } from "./metric-toggle";

interface SessionChartProps {
  data: SessionStat[];
  height?: number;
  showToggle?: boolean;
}

function getMetricValue(stat: SessionStat, metric: MetricKey): number {
  switch (metric) {
    case "pnl": return stat.totalPnl;
    case "winRate": return stat.winRate;
    case "pips": return stat.totalPips;
    case "tradeCount": return stat.tradeCount;
  }
}

function formatMetric(val: number, metric: MetricKey): string {
  switch (metric) {
    case "pnl": return `$${val.toFixed(2)}`;
    case "winRate": return `${val.toFixed(1)}%`;
    case "pips": return val.toFixed(1);
    case "tradeCount": return val.toString();
  }
}

export function SessionChart({ data, height = 240, showToggle = true }: SessionChartProps) {
  const [metric, setMetric] = useState<MetricKey>("pnl");

  if (data.length === 0) {
    return (
      <div className="flex h-[200px] items-center justify-center text-[13.5px] text-[var(--text-muted)]">
        No session data yet
      </div>
    );
  }

  const chartData = data.map((s) => ({
    ...s,
    name: SESSION_LABELS[s.session] || s.session,
    value: getMetricValue(s, metric),
    color: SESSION_COLORS[s.session] || CHART_COLORS.brand,
  }));

  const showRefLine = metric === "pnl" || metric === "pips";

  return (
    <div>
      {showToggle && (
        <div className="mb-4 flex justify-end">
          <MetricToggle value={metric} onChange={setMetric} />
        </div>
      )}
      <ResponsiveContainer width="100%" height={height}>
        <BarChart
          data={chartData}
          layout="vertical"
          margin={{ top: 0, right: 4, left: 0, bottom: 0 }}
        >
          <CartesianGrid
            strokeDasharray="3 3"
            stroke={CHART_COLORS.grid}
            horizontal={false}
          />
          <XAxis
            type="number"
            tick={CHART_AXIS_STYLE}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v: number) => formatMetric(v, metric)}
          />
          <YAxis
            type="category"
            dataKey="name"
            tick={CHART_AXIS_STYLE}
            tickLine={false}
            axisLine={false}
            width={80}
          />
          {showRefLine && (
            <ReferenceLine x={0} stroke={CHART_COLORS.grid} />
          )}
          <Tooltip
            content={({ active, payload }) => {
              const item = payload?.[0]?.payload as typeof chartData[number] | undefined;
              return (
                <ChartTooltip
                  active={active}
                  label={item?.name}
                  rows={
                    item
                      ? [
                          { label: "P&L", value: `$${item.totalPnl.toFixed(2)}`, color: item.color },
                          { label: "Win Rate", value: `${item.winRate.toFixed(1)}%` },
                          { label: "Trades", value: item.tradeCount.toString() },
                          { label: "Pips", value: item.totalPips.toFixed(1) },
                        ]
                      : []
                  }
                />
              );
            }}
          />
          <Bar dataKey="value" isAnimationActive={false} radius={[0, 4, 4, 0]}>
            {chartData.map((entry) => (
              <Cell key={entry.session} fill={entry.color} fillOpacity={0.8} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
