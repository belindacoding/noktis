"use client";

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
import type { DayOfWeekStat } from "@/lib/utils/analytics";
import { CHART_COLORS, CHART_AXIS_STYLE, DAY_LABELS } from "@/lib/chart-config";
import { ChartTooltip } from "@/components/analytics/chart-tooltip";

interface DayBarChartProps {
  data: DayOfWeekStat[];
}

export function DayBarChart({ data }: DayBarChartProps) {
  const chartData = data.map((d) => ({
    ...d,
    name: DAY_LABELS[d.day] || d.day,
    barColor: d.totalPnl >= 0 ? CHART_COLORS.profit : CHART_COLORS.loss,
  }));

  return (
    <ResponsiveContainer width="100%" height={200}>
      <BarChart data={chartData} margin={{ top: 0, right: 4, left: 0, bottom: 0 }}>
        <CartesianGrid
          strokeDasharray="3 3"
          stroke={CHART_COLORS.grid}
          vertical={false}
        />
        <XAxis
          dataKey="name"
          tick={CHART_AXIS_STYLE}
          tickLine={false}
          axisLine={false}
        />
        <YAxis
          tick={CHART_AXIS_STYLE}
          tickLine={false}
          axisLine={false}
          tickFormatter={(v: number) => `$${v.toFixed(0)}`}
          width={52}
        />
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
                        { label: "P&L", value: `$${item.totalPnl.toFixed(2)}`, color: item.barColor },
                        { label: "Win Rate", value: `${item.winRate.toFixed(1)}%` },
                        { label: "Trades", value: item.tradeCount.toString() },
                      ]
                    : []
                }
              />
            );
          }}
        />
        <Bar dataKey="totalPnl" isAnimationActive={false} radius={[4, 4, 0, 0]}>
          {chartData.map((entry) => (
            <Cell key={entry.day} fill={entry.barColor} fillOpacity={0.8} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
