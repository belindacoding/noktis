"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";

interface TradeFiltersProps {
  accounts: { id: string; name: string }[];
  symbols: string[];
}

const SESSIONS = [
  { value: "asian", label: "Asian" },
  { value: "london_open", label: "London Open" },
  { value: "london", label: "London" },
  { value: "overlap", label: "Overlap" },
  { value: "new_york", label: "New York" },
  { value: "off_hours", label: "Off Hours" },
];

const STATUSES = [
  { value: "open", label: "Open" },
  { value: "closed", label: "Closed" },
  { value: "cancelled", label: "Cancelled" },
];

export function TradeFilters({ accounts, symbols }: TradeFiltersProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const activeAccount = searchParams.get("accountId") || "";
  const activeSymbol = searchParams.get("symbol") || "";
  const activeSession = searchParams.get("session") || "";
  const activeDirection = searchParams.get("direction") || "";
  const activeStatus = searchParams.get("status") || "";

  const updateParams = useCallback(
    (updates: Record<string, string | null>) => {
      const params = new URLSearchParams(searchParams.toString());
      // Reset page when filters change
      params.delete("page");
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

  const hasFilters = activeAccount || activeSymbol || activeSession || activeDirection || activeStatus;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* Direction toggle */}
      <div className="flex items-center gap-0.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] p-0.5">
        {[
          { value: "", label: "All" },
          { value: "long", label: "Long" },
          { value: "short", label: "Short" },
        ].map((opt) => (
          <button
            key={opt.value}
            onClick={() => updateParams({ direction: opt.value || null })}
            className={`cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors duration-150 ${
              activeDirection === opt.value ||
              (opt.value === "" && !activeDirection)
                ? "bg-[var(--brand-light)] text-[var(--brand-primary)]"
                : "text-[var(--text-faint)] hover:text-[var(--text-secondary)]"
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Symbol filter */}
      {symbols.length > 0 && (
        <select
          value={activeSymbol}
          onChange={(e) => updateParams({ symbol: e.target.value || null })}
          className="cursor-pointer rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] px-3 py-1.5 text-[11px] font-medium text-[var(--text-secondary)] outline-none transition-colors hover:border-[var(--brand-border)] focus:border-[var(--border-focus)]"
        >
          <option value="">All Pairs</option>
          {symbols.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      )}

      {/* Session filter */}
      <select
        value={activeSession}
        onChange={(e) => updateParams({ session: e.target.value || null })}
        className="cursor-pointer rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] px-3 py-1.5 text-[11px] font-medium text-[var(--text-secondary)] outline-none transition-colors hover:border-[var(--brand-border)] focus:border-[var(--border-focus)]"
      >
        <option value="">All Sessions</option>
        {SESSIONS.map((s) => (
          <option key={s.value} value={s.value}>
            {s.label}
          </option>
        ))}
      </select>

      {/* Status filter */}
      <select
        value={activeStatus}
        onChange={(e) => updateParams({ status: e.target.value || null })}
        className="cursor-pointer rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] px-3 py-1.5 text-[11px] font-medium text-[var(--text-secondary)] outline-none transition-colors hover:border-[var(--brand-border)] focus:border-[var(--border-focus)]"
      >
        <option value="">All Statuses</option>
        {STATUSES.map((s) => (
          <option key={s.value} value={s.value}>
            {s.label}
          </option>
        ))}
      </select>

      {/* Account filter */}
      {accounts.length > 0 && (
        <select
          value={activeAccount}
          onChange={(e) => updateParams({ accountId: e.target.value || null })}
          className="cursor-pointer rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] px-3 py-1.5 text-[11px] font-medium text-[var(--text-secondary)] outline-none transition-colors hover:border-[var(--brand-border)] focus:border-[var(--border-focus)]"
        >
          <option value="">All Accounts</option>
          {accounts.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
      )}

      {/* Reset button */}
      {hasFilters && (
        <Button
          variant="ghost"
          size="sm"
          className="h-7 gap-1 px-2 text-[11px] text-[var(--text-muted)]"
          onClick={() =>
            updateParams({
              accountId: null,
              symbol: null,
              session: null,
              direction: null,
              status: null,
            })
          }
        >
          <X className="h-3 w-3" />
          Reset
        </Button>
      )}
    </div>
  );
}
