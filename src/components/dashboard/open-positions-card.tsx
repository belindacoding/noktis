import Link from "next/link";
import { ArrowLeftRight } from "lucide-react";
import type { Trade } from "@/types";
import { toNum } from "@/lib/utils/analytics";

interface OpenPositionsCardProps {
  openTrades: Trade[];
  recentTrades: Trade[];
}

function formatTimeSince(date: Date): string {
  const now = Date.now();
  const diffMs = now - new Date(date).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  const remainMins = mins % 60;
  if (hours < 24) return `${hours}h ${remainMins}m`;
  const days = Math.floor(hours / 24);
  return `${days}d ${hours % 24}h`;
}

function TradeRow({
  trade,
  showPnl,
  showTimeSince,
}: {
  trade: Trade;
  showPnl: boolean;
  showTimeSince: boolean;
}) {
  const pnl = toNum(trade.profitLoss);
  const pips = toNum(trade.pips);

  return (
    <Link
      href={`/trades/${trade.id}`}
      className="flex items-center justify-between px-5 py-2.5 transition-colors hover:bg-[var(--bg-subtle)]"
    >
      <div className="flex items-center gap-3">
        <span
          className="flex h-6 w-6 items-center justify-center rounded text-[9px] font-bold uppercase"
          style={{
            backgroundColor:
              trade.direction === "long"
                ? "var(--color-profit-bg)"
                : "var(--color-loss-bg)",
            color:
              trade.direction === "long"
                ? "var(--color-profit)"
                : "var(--color-loss)",
          }}
        >
          {trade.direction === "long" ? "L" : "S"}
        </span>
        <div>
          <p className="text-[12px] font-semibold text-[var(--text-primary)]">
            {trade.symbol}
          </p>
          <p className="text-[11px] text-[var(--text-muted)]">
            {showTimeSince
              ? formatTimeSince(trade.openedAt)
              : trade.closedAt
                ? new Date(trade.closedAt).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                  })
                : ""}
          </p>
        </div>
      </div>
      <div className="text-right">
        {showPnl ? (
          <>
            <p
              className="text-[12px] font-semibold"
              style={{
                color: pnl >= 0 ? "var(--color-profit)" : "var(--color-loss)",
              }}
            >
              {pnl >= 0 ? "+" : ""}${pnl.toFixed(2)}
            </p>
            <p className="text-[11px] text-[var(--text-muted)]">
              {pips >= 0 ? "+" : ""}
              {pips.toFixed(1)} pips
            </p>
          </>
        ) : (
          <>
            <p className="text-[12px] font-medium text-[var(--text-secondary)]">
              {toNum(trade.lotSize).toFixed(2)} lots
            </p>
            <p className="text-[11px] text-[var(--text-muted)]">
              @ {toNum(trade.entryPrice).toFixed(trade.symbol.includes("JPY") ? 3 : 5)}
            </p>
          </>
        )}
      </div>
    </Link>
  );
}

export function OpenPositionsCard({
  openTrades,
  recentTrades,
}: OpenPositionsCardProps) {
  const hasOpen = openTrades.length > 0;
  const displayTrades = hasOpen ? openTrades : recentTrades;
  const title = hasOpen ? "Open Positions" : "Recent Trades";

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)]">
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3">
        <div className="flex items-center gap-2">
          <h2 className="text-[13px] font-semibold text-[var(--text-primary)]">
            {title}
          </h2>
          {hasOpen && (
            <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[var(--brand-light)] px-1.5 text-[10px] font-bold text-[var(--brand-primary)]">
              {openTrades.length}
            </span>
          )}
        </div>
        <Link
          href="/trades"
          className="text-[12px] font-medium text-[var(--brand-primary)] transition-colors hover:text-[var(--brand-primary-hover)]"
        >
          View All
        </Link>
      </div>

      {displayTrades.length > 0 ? (
        <div className="divide-y divide-[var(--border-subtle)]">
          {displayTrades.map((trade) => (
            <TradeRow
              key={trade.id}
              trade={trade}
              showPnl={!hasOpen}
              showTimeSince={hasOpen}
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-10">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)]">
            <ArrowLeftRight className="h-4 w-4 text-[var(--text-muted)]" />
          </div>
          <p className="mt-3 text-[13px] font-medium text-[var(--text-secondary)]">
            No trades yet
          </p>
          <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">
            Your positions will appear here
          </p>
        </div>
      )}
    </div>
  );
}
