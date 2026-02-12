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
  Cell,
} from "recharts";
import type { PairStat } from "@/lib/utils/analytics";
import { CHART_COLORS, CHART_AXIS_STYLE } from "@/lib/chart-config";
import { ChartTooltip } from "./chart-tooltip";
import { MetricToggle, type MetricKey } from "./metric-toggle";

interface PairBreakdownProps {
  data: PairStat[];
  height?: number;
  maxPairs?: number;
  showTable?: boolean;
}

function getMetricValue(stat: PairStat, metric: MetricKey): number {
  switch (metric) {
    case "pnl": return stat.totalPnl;
    case "winRate": return stat.winRate;
    case "pips": return stat.totalPips;
    case "tradeCount": return stat.tradeCount;
  }
}

function formatMetric(val: number, metric: MetricKey): string {
  switch (metric) {
    case "pnl": return `$${val.toFixed(0)}`;
    case "winRate": return `${val.toFixed(0)}%`;
    case "pips": return val.toFixed(0);
    case "tradeCount": return val.toString();
  }
}

const CATEGORY_COLORS: Record<string, string> = {
  major: "var(--color-info)",
  minor: "var(--session-overlap)",
  exotic: "var(--session-asian)",
  metal: "var(--brand-primary)",
  unknown: "var(--text-faint)",
};

export function PairBreakdown({ data, height = 280, maxPairs = 12, showTable = true }: PairBreakdownProps) {
  const [metric, setMetric] = useState<MetricKey>("pnl");

  if (data.length === 0) {
    return (
      <div className="flex h-[200px] items-center justify-center text-[13.5px] text-[var(--text-muted)]">
        No pair data yet
      </div>
    );
  }

  const topPairs = maxPairs > 0 ? data.slice(0, maxPairs) : data;
  const chartData = topPairs.map((p) => ({
    ...p,
    value: getMetricValue(p, metric),
    barColor: p.totalPnl >= 0 ? CHART_COLORS.profit : CHART_COLORS.loss,
  }));

  return (
    <div>
      <div className="mb-4 flex justify-end">
        <MetricToggle value={metric} onChange={setMetric} />
      </div>
      {height > 0 && <ResponsiveContainer width="100%" height={height}>
        <BarChart data={chartData} margin={{ top: 0, right: 4, left: 0, bottom: 0 }}>
          <CartesianGrid
            strokeDasharray="3 3"
            stroke={CHART_COLORS.grid}
            vertical={false}
          />
          <XAxis
            dataKey="symbol"
            tick={CHART_AXIS_STYLE}
            tickLine={false}
            axisLine={false}
            angle={-45}
            textAnchor="end"
            height={50}
          />
          <YAxis
            tick={CHART_AXIS_STYLE}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v: number) => formatMetric(v, metric)}
            width={52}
          />
          <Tooltip
            content={({ active, payload }) => {
              const item = payload?.[0]?.payload as typeof chartData[number] | undefined;
              return (
                <ChartTooltip
                  active={active}
                  label={item?.symbol}
                  rows={
                    item
                      ? [
                          { label: "P&L", value: `$${item.totalPnl.toFixed(2)}`, color: item.barColor },
                          { label: "Win Rate", value: `${item.winRate.toFixed(1)}%` },
                          { label: "Trades", value: item.tradeCount.toString() },
                          { label: "Pips", value: item.totalPips.toFixed(1) },
                          { label: "Profit Factor", value: item.profitFactor.toFixed(2) },
                        ]
                      : []
                  }
                />
              );
            }}
          />
          <Bar dataKey="value" isAnimationActive={false} radius={[4, 4, 0, 0]}>
            {chartData.map((entry) => (
              <Cell
                key={entry.symbol}
                fill={metric === "pnl" || metric === "pips" ? entry.barColor : CHART_COLORS.brand}
                fillOpacity={0.8}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>}

      {showTable && (
        <div className="mt-5 overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-[var(--border-subtle)]">
                <th className="pb-2 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-faint)]">Symbol</th>
                <th className="pb-2 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-faint)]">Category</th>
                <th className="pb-2 text-right text-[10px] font-semibold uppercase tracking-wider text-[var(--text-faint)]">Trades</th>
                <th className="pb-2 text-right text-[10px] font-semibold uppercase tracking-wider text-[var(--text-faint)]">Win Rate</th>
                <th className="pb-2 text-right text-[10px] font-semibold uppercase tracking-wider text-[var(--text-faint)]">P&L</th>
                <th className="pb-2 text-right text-[10px] font-semibold uppercase tracking-wider text-[var(--text-faint)]">Pips</th>
                <th className="pb-2 text-right text-[10px] font-semibold uppercase tracking-wider text-[var(--text-faint)]">PF</th>
              </tr>
            </thead>
            <tbody>
              {data.map((p) => (
                <tr
                  key={p.symbol}
                  className="border-b border-[var(--border-subtle)] last:border-0"
                >
                  <td className="py-2.5 text-[12px] font-semibold text-[var(--text-primary)]">
                    {p.symbol}
                  </td>
                  <td className="py-2.5">
                    <span
                      className="rounded-md px-2 py-0.5 text-[10px] font-medium capitalize"
                      style={{
                        backgroundColor: `${CATEGORY_COLORS[p.category] || CATEGORY_COLORS.unknown}12`,
                        color: CATEGORY_COLORS[p.category] || CATEGORY_COLORS.unknown,
                      }}
                    >
                      {p.category}
                    </span>
                  </td>
                  <td className="py-2.5 text-right text-[12px] text-[var(--text-secondary)]">
                    {p.tradeCount}
                  </td>
                  <td className="py-2.5 text-right text-[12px] text-[var(--text-secondary)]">
                    {p.winRate.toFixed(1)}%
                  </td>
                  <td
                    className="py-2.5 text-right text-[12px] font-medium"
                    style={{ color: p.totalPnl >= 0 ? CHART_COLORS.profit : CHART_COLORS.loss }}
                  >
                    {p.totalPnl >= 0 ? "+" : ""}${p.totalPnl.toFixed(2)}
                  </td>
                  <td className="py-2.5 text-right text-[12px] text-[var(--text-secondary)]">
                    {p.totalPips.toFixed(1)}
                  </td>
                  <td className="py-2.5 text-right text-[12px] text-[var(--text-secondary)]">
                    {p.profitFactor.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
