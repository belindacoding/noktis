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
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
      {/* Date presets */}
      <div className="flex items-center gap-1 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] p-1">
        {DATE_PRESETS.map((preset) => (
          <button
            key={preset.key}
            onClick={() => updateParams({ period: preset.key === "ALL" ? null : preset.key })}
            className={`cursor-pointer rounded-md px-2.5 py-1 text-[12px] font-medium transition-colors duration-150 ${
              activePreset === preset.key || (preset.key === "ALL" && !searchParams.has("period"))
                ? "bg-[var(--brand-light)] text-[var(--brand-primary)]"
                : "text-[var(--text-muted)] hover:text-[var(--text-secondary)]"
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
          className="cursor-pointer rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] px-3 py-1.5 text-[12px] font-medium text-[var(--text-secondary)] outline-none transition-colors hover:border-[var(--brand-border)] focus:border-[var(--border-focus)]"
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
