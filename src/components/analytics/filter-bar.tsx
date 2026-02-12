"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";

interface FilterBarProps {
  accounts?: { id: string; name: string }[];
}

const DATE_PRESETS = [
  { key: "1W", label: "1W", days: 7 },
  { key: "1M", label: "1M", days: 30 },
  { key: "3M", label: "3M", days: 90 },
  { key: "6M", label: "6M", days: 180 },
  { key: "YTD", label: "YTD", days: 0 },
  { key: "ALL", label: "All", days: -1 },
] as const;

export function FilterBar({ accounts }: FilterBarProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const activePreset = searchParams.get("period") || "ALL";
  const activeAccount = searchParams.get("accountId") || "";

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

  return (
    <div className="flex flex-wrap items-center gap-3">
      {/* Date presets */}
      <div className="flex items-center gap-1 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] p-1">
        {DATE_PRESETS.map((preset) => (
          <button
            key={preset.key}
            onClick={() => updateParams({ period: preset.key === "ALL" ? null : preset.key })}
            className={`cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors duration-150 ${
              activePreset === preset.key || (preset.key === "ALL" && !searchParams.has("period"))
                ? "bg-[var(--brand-light)] text-[var(--brand-primary)]"
                : "text-[var(--text-faint)] hover:text-[var(--text-secondary)]"
            }`}
          >
            {preset.label}
          </button>
        ))}
      </div>

      {/* Account filter */}
      {accounts && accounts.length > 0 && (
        <select
          value={activeAccount}
          onChange={(e) => updateParams({ accountId: e.target.value || null })}
          className="cursor-pointer rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] px-3 py-1.5 text-[11px] font-medium text-[var(--text-secondary)] outline-none transition-colors hover:border-[var(--brand-border)] focus:border-[var(--border-focus)]"
        >
          <option value="">All Accounts</option>
          {accounts.map((acc) => (
            <option key={acc.id} value={acc.id}>
              {acc.name}
            </option>
          ))}
        </select>
      )}
    </div>
  );
}

/** Parse URL search params to get date range for server-side filtering */
export function getDateRangeFromParams(
  searchParams: Record<string, string | string[] | undefined>
): { from: Date | null; to: Date | null } {
  const period = typeof searchParams.period === "string" ? searchParams.period : null;
  if (!period) return { from: null, to: null };

  const now = new Date();
  const to = now;
  let from: Date;

  switch (period) {
    case "1W":
      from = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      break;
    case "1M":
      from = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      break;
    case "3M":
      from = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
      break;
    case "6M":
      from = new Date(now.getTime() - 180 * 24 * 60 * 60 * 1000);
      break;
    case "YTD":
      from = new Date(Date.UTC(now.getUTCFullYear(), 0, 1));
      break;
    default:
      return { from: null, to: null };
  }

  return { from, to };
}
