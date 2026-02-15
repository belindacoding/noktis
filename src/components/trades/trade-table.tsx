"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";
import { ChevronUp, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

interface Trade {
  id: string;
  symbol: string;
  direction: string;
  lotSize: string;
  entryPrice: string;
  exitPrice: string | null;
  profitLoss: string | null;
  pips: string | null;
  session: string | null;
  status: string;
  openedAt: string | Date;
}

interface TradeTableProps {
  trades: Trade[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

const SESSION_COLORS: Record<string, string> = {
  asian: "var(--session-asian)",
  london_open: "var(--session-london)",
  london: "var(--session-london)",
  overlap: "var(--session-overlap)",
  new_york: "var(--session-newyork)",
  off_hours: "var(--text-faint)",
};

const SESSION_LABELS: Record<string, string> = {
  asian: "Asian",
  london_open: "LDN Open",
  london: "London",
  overlap: "Overlap",
  new_york: "New York",
  off_hours: "Off Hrs",
};

function formatPnl(val: string | null): string {
  if (!val) return "—";
  const n = parseFloat(val);
  return n >= 0 ? `+$${n.toFixed(2)}` : `-$${Math.abs(n).toFixed(2)}`;
}

function formatPips(val: string | null): string {
  if (!val) return "—";
  const n = parseFloat(val);
  return n >= 0 ? `+${n.toFixed(1)}` : `${n.toFixed(1)}`;
}

function formatDate(val: string | Date): string {
  const d = new Date(val);
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

type SortableColumn = "symbol" | "lotSize" | "profitLoss" | "pips" | "openedAt";

const SORTABLE_COLUMNS: { key: SortableColumn; label: string }[] = [
  { key: "symbol", label: "Pair" },
  { key: "lotSize", label: "Lots" },
  { key: "profitLoss", label: "P&L" },
  { key: "pips", label: "Pips" },
  { key: "openedAt", label: "Date" },
];

export function TradeTable({
  trades,
  page,
  pageSize,
  total,
  totalPages,
}: TradeTableProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentSort = searchParams.get("sortBy") || "openedAt";
  const currentDir = searchParams.get("sortDir") || "desc";

  const updateParams = useCallback(
    (updates: Record<string, string | null>) => {
      const params = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(updates)) {
        if (value === null || value === "") {
          params.delete(key);
        } else {
          params.set(key, value);
        }
      }
      router.push(`?${params.toString()}`);
    },
    [router, searchParams]
  );

  const handleSort = (col: SortableColumn) => {
    if (currentSort === col) {
      updateParams({ sortDir: currentDir === "desc" ? "asc" : "desc" });
    } else {
      updateParams({ sortBy: col, sortDir: "desc" });
    }
  };

  const SortIcon = ({ col }: { col: string }) => {
    if (currentSort !== col) return null;
    return currentDir === "asc" ? (
      <ChevronUp className="ml-0.5 inline h-3 w-3" />
    ) : (
      <ChevronDown className="ml-0.5 inline h-3 w-3" />
    );
  };

  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)]">
      <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            {SORTABLE_COLUMNS.slice(0, 1).map((col) => (
              <TableHead
                key={col.key}
                className="cursor-pointer text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]"
                onClick={() => handleSort(col.key)}
              >
                {col.label}
                <SortIcon col={col.key} />
              </TableHead>
            ))}
            <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Entry
            </TableHead>
            <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Exit
            </TableHead>
            {SORTABLE_COLUMNS.slice(1, 2).map((col) => (
              <TableHead
                key={col.key}
                className="cursor-pointer text-right text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]"
                onClick={() => handleSort(col.key)}
              >
                {col.label}
                <SortIcon col={col.key} />
              </TableHead>
            ))}
            {SORTABLE_COLUMNS.slice(2, 4).map((col) => (
              <TableHead
                key={col.key}
                className="cursor-pointer text-right text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]"
                onClick={() => handleSort(col.key)}
              >
                {col.label}
                <SortIcon col={col.key} />
              </TableHead>
            ))}
            <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Session
            </TableHead>
            <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Status
            </TableHead>
            {SORTABLE_COLUMNS.slice(4).map((col) => (
              <TableHead
                key={col.key}
                className="cursor-pointer text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]"
                onClick={() => handleSort(col.key)}
              >
                {col.label}
                <SortIcon col={col.key} />
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {trades.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={9}
                className="h-[300px] text-center text-[13.5px] text-[var(--text-muted)]"
              >
                No trades found. Adjust your filters or add a new trade.
              </TableCell>
            </TableRow>
          ) : (
            trades.map((trade) => {
              const pnl = trade.profitLoss ? parseFloat(trade.profitLoss) : null;
              const pipsVal = trade.pips ? parseFloat(trade.pips) : null;
              const isProfit = pnl != null && pnl > 0;
              const isLoss = pnl != null && pnl < 0;
              const sessionColor =
                SESSION_COLORS[trade.session || ""] || "var(--text-faint)";

              return (
                <TableRow
                  key={trade.id}
                  className="cursor-pointer transition-colors hover:bg-[var(--bg-card-hover)]"
                  onClick={() => router.push(`/trades/${trade.id}`)}
                >
                  <TableCell className="text-[13px] font-medium text-[var(--text-primary)]">
                    <span>{trade.symbol}</span>
                    <span
                      className={cn(
                        "ml-1.5 inline-block rounded-sm px-1.5 py-0.5 text-[11px] font-semibold uppercase",
                        trade.direction === "long"
                          ? "bg-[var(--color-profit-bg)] text-[var(--color-profit)] border border-[var(--color-profit-border)]"
                          : "bg-[var(--color-loss-bg)] text-[var(--color-loss)] border border-[var(--color-loss-border)]"
                      )}
                    >
                      {trade.direction === "long" ? "L" : "S"}
                    </span>
                  </TableCell>
                  <TableCell className="tabular-nums text-[13px] text-[var(--text-secondary)]">
                    {parseFloat(trade.entryPrice).toFixed(
                      trade.symbol.includes("JPY") || trade.symbol === "XAUUSD" ? 2 : 5
                    )}
                  </TableCell>
                  <TableCell className="tabular-nums text-[13px] text-[var(--text-secondary)]">
                    {trade.exitPrice
                      ? parseFloat(trade.exitPrice).toFixed(
                          trade.symbol.includes("JPY") || trade.symbol === "XAUUSD" ? 2 : 5
                        )
                      : "—"}
                  </TableCell>
                  <TableCell className="tabular-nums text-right text-[13px] text-[var(--text-secondary)]">
                    {parseFloat(trade.lotSize).toFixed(2)}
                  </TableCell>
                  <TableCell
                    className={cn(
                      "tabular-nums text-right text-[13px] font-medium",
                      isProfit && "text-[var(--color-profit)]",
                      isLoss && "text-[var(--color-loss)]",
                      !isProfit && !isLoss && "text-[var(--text-muted)]"
                    )}
                  >
                    {formatPnl(trade.profitLoss)}
                  </TableCell>
                  <TableCell
                    className={cn(
                      "tabular-nums text-right text-[13px] font-medium",
                      pipsVal != null && pipsVal > 0 && "text-[var(--color-profit)]",
                      pipsVal != null && pipsVal < 0 && "text-[var(--color-loss)]",
                      (pipsVal == null || pipsVal === 0) && "text-[var(--text-muted)]"
                    )}
                  >
                    {formatPips(trade.pips)}
                  </TableCell>
                  <TableCell>
                    {trade.session && (
                      <span
                        className="inline-block rounded-full border px-2 py-0.5 text-[11px] font-medium"
                        style={{
                          color: sessionColor,
                          borderColor: `${sessionColor}40`,
                          backgroundColor: `${sessionColor}10`,
                        }}
                      >
                        {SESSION_LABELS[trade.session] || trade.session}
                      </span>
                    )}
                  </TableCell>
                  <TableCell>
                    <span
                      className={cn(
                        "inline-block rounded-full px-2 py-0.5 text-[11px] font-medium",
                        trade.status === "closed" &&
                          "bg-[var(--bg-subtle)] text-[var(--text-secondary)]",
                        trade.status === "open" &&
                          "bg-[var(--color-info-bg)] text-[var(--color-info)] border border-[var(--color-info-border)]",
                        trade.status === "cancelled" &&
                          "bg-[var(--color-warning-bg)] text-[var(--color-warning)] border border-[var(--color-warning-border)]"
                      )}
                    >
                      {trade.status}
                    </span>
                  </TableCell>
                  <TableCell className="text-[13px] text-[var(--text-muted)]">
                    {formatDate(trade.openedAt)}
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
      </div>

      {/* Pagination footer */}
      {total > 0 && (
        <div className="flex items-center justify-between border-t border-[var(--border-default)] px-4 py-3">
          <p className="text-[12px] text-[var(--text-muted)]">
            Showing {start}–{end} of {total}
          </p>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              disabled={page <= 1}
              onClick={() => updateParams({ page: String(page - 1) })}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </Button>
            <span className="px-2 text-[11px] tabular-nums text-[var(--text-secondary)]">
              {page} / {totalPages}
            </span>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              disabled={page >= totalPages}
              onClick={() => updateParams({ page: String(page + 1) })}
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
