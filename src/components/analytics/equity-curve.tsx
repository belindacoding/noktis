"use client";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import type { EquityPoint } from "@/lib/utils/analytics";
import { CHART_COLORS, CHART_AXIS_STYLE } from "@/lib/chart-config";
import { ChartTooltip } from "./chart-tooltip";
import { TrendingUp, Upload } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

interface EquityCurveProps {
  data: EquityPoint[];
  height?: number;
}

function EmptyState() {
  const placeholderData = [2, 3, 2.5, 4, 3.5, 5, 4, 6, 5, 7, 6, 7.5, 6.5, 8, 7, 9];

  return (
    <div className="relative">
      <div className="flex items-end gap-1 h-[200px] opacity-[0.08]">
        {placeholderData.map((h, i) => (
          <div
            key={i}
            className="flex-1 rounded-sm bg-[var(--brand-primary)]"
            style={{ height: `${(h / 10) * 100}%` }}
          />
        ))}
      </div>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-sm">
          <TrendingUp className="h-5 w-5 text-[var(--brand-primary)]" />
        </div>
        <p className="mt-3 text-[13.5px] font-semibold text-[var(--text-primary)]">
          Your equity curve will appear here
        </p>
        <p className="mt-1 text-[12px] text-[var(--text-muted)]">
          Import or log your first trades to get started
        </p>
        <Link href="/trades/import" className="mt-4">
          <Button
            size="sm"
            className="h-8 cursor-pointer gap-2 rounded-lg bg-[var(--brand-primary)] px-4 text-[12px] font-semibold text-white transition-all duration-200 hover:bg-[var(--brand-primary-hover)]"
          >
            <Upload className="h-3.5 w-3.5" />
            Import Trades
          </Button>
        </Link>
      </div>
    </div>
  );
}

function formatBalance(val: number): string {
  if (Math.abs(val) >= 1000) return `$${(val / 1000).toFixed(1)}k`;
  return `$${val.toFixed(0)}`;
}

export function EquityCurve({ data, height = 240 }: EquityCurveProps) {
  if (data.length === 0) return <EmptyState />;

  const lastPoint = data[data.length - 1];
  const firstPoint = data[0];
  const isProfit = lastPoint.balance >= firstPoint.balance;
  const strokeColor = isProfit ? CHART_COLORS.profit : CHART_COLORS.loss;
  const gradientId = "equityGradient";

  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={strokeColor} stopOpacity={0.15} />
            <stop offset="100%" stopColor={strokeColor} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid
          strokeDasharray="3 3"
          stroke={CHART_COLORS.grid}
          vertical={false}
        />
        <XAxis
          dataKey="date"
          tick={CHART_AXIS_STYLE}
          tickLine={false}
          axisLine={false}
          tickFormatter={(d: string) => {
            const date = new Date(d);
            return `${date.getMonth() + 1}/${date.getDate()}`;
          }}
          minTickGap={40}
        />
        <YAxis
          tick={CHART_AXIS_STYLE}
          tickLine={false}
          axisLine={false}
          tickFormatter={formatBalance}
          width={52}
        />
        <Tooltip
          content={({ active, label, payload }) => (
            <ChartTooltip
              active={active}
              label={typeof label === "string" ? label : String(label ?? "")}
              rows={
                payload?.[0]
                  ? [
                      {
                        label: "Balance",
                        value: `$${(payload[0].value as number).toFixed(2)}`,
                        color: strokeColor,
                      },
                      {
                        label: "Daily P&L",
                        value: `${(payload[0].payload as EquityPoint).dailyPnl >= 0 ? "+" : ""}$${(payload[0].payload as EquityPoint).dailyPnl.toFixed(2)}`,
                      },
                    ]
                  : []
              }
            />
          )}
        />
        <Area
          type="monotone"
          dataKey="balance"
          stroke={strokeColor}
          strokeWidth={2}
          fill={`url(#${gradientId})`}
          isAnimationActive={false}
          dot={false}
          activeDot={{ r: 3, strokeWidth: 0, fill: strokeColor }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
