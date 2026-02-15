import Link from "next/link";
import { Plus } from "lucide-react";
import type { Account } from "@/types";
import { toNum } from "@/lib/utils/analytics";
import { cn } from "@/lib/utils";

interface MiniCompliance {
  dailyLossUsedPct: number;
}

interface AccountSummaryStripProps {
  accounts: Account[];
  accountTodayPnl: Record<string, number>;
  complianceResults: Record<string, MiniCompliance>;
}

const ACCOUNT_TYPE_COLORS: Record<string, string> = {
  prop_challenge: "var(--color-warning)",
  prop_funded: "var(--color-profit)",
  personal: "var(--brand-primary)",
  demo: "var(--text-muted)",
};

const ACCOUNT_TYPE_LABELS: Record<string, string> = {
  prop_challenge: "Challenge",
  prop_funded: "Funded",
  personal: "Personal",
  demo: "Demo",
};

export function AccountSummaryStrip({
  accounts,
  accountTodayPnl,
  complianceResults,
}: AccountSummaryStripProps) {
  if (accounts.length === 0) {
    return (
      <Link
        href="/settings/accounts"
        className="group flex items-center gap-3 rounded-xl border border-dashed border-[var(--border-default)] bg-[var(--bg-card)] px-5 py-4 transition-colors hover:border-[var(--brand-border)] hover:bg-[var(--bg-subtle)]"
      >
        <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)] transition-colors group-hover:border-[var(--brand-border)]">
          <Plus className="h-4 w-4 text-[var(--text-muted)]" />
        </div>
        <div>
          <p className="text-[13px] font-semibold text-[var(--text-primary)]">
            Add your first account
          </p>
          <p className="text-[11px] text-[var(--text-muted)]">
            Connect a trading account to get started
          </p>
        </div>
      </Link>
    );
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:overflow-x-auto pb-1 scrollbar-thin">
      {accounts.map((account) => {
        const todayPnl = accountTodayPnl[account.id] ?? 0;
        const balance = toNum(account.currentBalance) || toNum(account.initialBalance);
        const isPropFirm = account.accountType === "prop_challenge" || account.accountType === "prop_funded";
        const compliance = complianceResults[account.id];
        const dotColor = ACCOUNT_TYPE_COLORS[account.accountType] ?? "var(--text-muted)";
        const typeLabel = ACCOUNT_TYPE_LABELS[account.accountType] ?? account.accountType;

        return (
          <Link
            key={account.id}
            href={isPropFirm ? "/prop-firm" : `/accounts/${account.id}`}
            className="group relative flex min-w-[200px] flex-1 flex-col gap-2 overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] px-4 py-3 transition-all hover:border-[var(--brand-border)] hover:shadow-[0_2px_12px_-4px_rgba(0,0,0,0.06)]"
          >
            {/* Account name + type */}
            <div className="flex items-center gap-2">
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: dotColor }}
              />
              <span className="truncate text-[12px] font-semibold text-[var(--text-primary)]">
                {account.name}
              </span>
              <span className="shrink-0 rounded-md bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                {typeLabel}
              </span>
            </div>

            {/* Balance + Today's P&L */}
            <div className="flex items-baseline justify-between">
              <span className="text-[11px] text-[var(--text-muted)]">
                ${balance.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
              <span
                className="text-[12px] font-semibold"
                style={{ color: todayPnl >= 0 ? "var(--color-profit)" : "var(--color-loss)" }}
              >
                {todayPnl >= 0 ? "+" : ""}${todayPnl.toFixed(2)}
              </span>
            </div>

            {/* Prop firm: daily loss bar */}
            {isPropFirm && compliance && (
              <div className="flex items-center gap-2">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all",
                      compliance.dailyLossUsedPct < 50 && "bg-[var(--color-profit)]",
                      compliance.dailyLossUsedPct >= 50 && compliance.dailyLossUsedPct < 80 && "bg-[var(--color-warning)]",
                      compliance.dailyLossUsedPct >= 80 && "bg-[var(--color-loss)]"
                    )}
                    style={{ width: `${Math.min(compliance.dailyLossUsedPct, 100)}%` }}
                  />
                </div>
                <span className="text-[10px] font-medium text-[var(--text-muted)]">
                  {compliance.dailyLossUsedPct.toFixed(0)}% daily
                </span>
              </div>
            )}
          </Link>
        );
      })}
    </div>
  );
}
