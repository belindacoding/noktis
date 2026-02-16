import { auth } from "@clerk/nextjs/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getPropFirmAccountsByUserId } from "@/db/queries/accounts";
import { computeAccountCompliance } from "@/lib/utils/compliance";
import { ComplianceGauge } from "@/components/prop-firm/compliance-gauge";
import { ComplianceStatusBadge } from "@/components/prop-firm/compliance-status-badge";
import { ComplianceAlertTimeline } from "@/components/prop-firm/compliance-alert-timeline";
import { PropFirmAccountSelector } from "@/components/prop-firm/prop-firm-account-selector";
import { PropRulesCard } from "@/components/accounts/prop-rules-card";
import { cn } from "@/lib/utils";

export default async function PropFirmPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  let propAccounts: Awaited<ReturnType<typeof getPropFirmAccountsByUserId>> = [];

  try {
    const { userId: clerkId } = await auth();
    if (clerkId) {
      const user = await db.query.users.findFirst({
        where: eq(users.clerkId, clerkId),
      });
      if (user) {
        propAccounts = await getPropFirmAccountsByUserId(user.id);
      }
    }
  } catch {
    // DB not available — show empty state
  }

  // Empty state: no prop accounts
  if (propAccounts.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            Prop Firm Compliance
          </h1>
          <p className="mt-1 text-[13.5px] text-[var(--text-muted)]">
            Track your prop firm challenge rules and compliance
          </p>
        </div>

        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-7">
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--bg-subtle)]">
              <Plus className="h-5 w-5 text-[var(--text-faint)]" />
            </div>
            <p className="text-[15px] font-medium text-[var(--text-primary)]">
              No prop firm accounts yet
            </p>
            <p className="mt-1 max-w-sm text-[13px] text-[var(--text-muted)]">
              Create a prop firm account (challenge or funded) to start tracking
              your compliance in real time.
            </p>
            <Link href="/accounts" className="mt-4">
              <Button
                variant="outline"
                className="border-[var(--brand-border)] text-[var(--brand-primary)] hover:bg-[var(--brand-light)]"
              >
                Go to Accounts
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Select account from searchParams or default to first
  const params = await searchParams;
  const selectedId = params.accountId ?? propAccounts[0].id;
  const selectedAccount =
    propAccounts.find((a) => a.id === selectedId) ?? propAccounts[0];

  let result: Awaited<ReturnType<typeof computeAccountCompliance>>;
  try {
    result = await computeAccountCompliance(selectedAccount);
  } catch {
    // Compliance computation failed — show empty state
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            Prop Firm Compliance
          </h1>
          <p className="mt-1 text-[13.5px] text-[var(--text-muted)]">
            Track your prop firm challenge rules and compliance
          </p>
        </div>
        <div className="flex h-[200px] items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)]">
          <p className="text-[13.5px] text-[var(--text-muted)]">
            Unable to load compliance data. Please try refreshing the page.
          </p>
        </div>
      </div>
    );
  }

  const { compliance } = result;

  const pnl = result.currentBalance - result.initialBalance;
  const pnlPct =
    result.initialBalance > 0
      ? ((pnl / result.initialBalance) * 100).toFixed(2)
      : "0.00";

  const firmLabel = selectedAccount.propFirm
    ? selectedAccount.propFirm.toUpperCase()
    : "Prop Firm";
  const phaseLabel = selectedAccount.propPhase
    ? selectedAccount.propPhase.charAt(0).toUpperCase() +
      selectedAccount.propPhase.slice(1)
    : "";

  // Trading days subtitle
  const minDays = selectedAccount.minTradingDays;
  const tradingDaysPct =
    minDays && minDays > 0
      ? Math.min((result.tradingDayCount / minDays) * 100, 100)
      : 100;
  const tradingDaysSub = minDays
    ? `${result.tradingDayCount} / ${minDays} days`
    : `${result.tradingDayCount} days`;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-bold tracking-tight text-[var(--text-primary)]">
            Prop Firm Compliance
          </h1>
          <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">
            Real-time compliance tracking for your prop firm accounts
          </p>
        </div>
        <PropFirmAccountSelector
          accounts={propAccounts.map((a) => ({
            id: a.id,
            name: a.name,
            propFirm: a.propFirm,
          }))}
        />
      </div>

      {/* Status banner */}
      <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <ComplianceStatusBadge compliance={compliance} />
            <div>
              <p className="text-[14px] font-semibold text-[var(--text-primary)]">
                {selectedAccount.name}
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">
                {firmLabel}
                {phaseLabel && ` · ${phaseLabel}`}
              </p>
            </div>
          </div>
          <div className="flex gap-6">
            <div className="text-right">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-[var(--text-faint)]">
                Initial
              </p>
              <p className="text-[14px] font-bold tabular-nums text-[var(--text-primary)]">
                ${result.initialBalance.toLocaleString("en-US", { minimumFractionDigits: 2 })}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-[var(--text-faint)]">
                Current
              </p>
              <p className="text-[14px] font-bold tabular-nums text-[var(--text-primary)]">
                ${result.currentBalance.toLocaleString("en-US", { minimumFractionDigits: 2 })}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-[var(--text-faint)]">
                P&L
              </p>
              <p
                className={cn(
                  "text-[14px] font-bold tabular-nums",
                  pnl >= 0
                    ? "text-[var(--color-profit)]"
                    : "text-[var(--color-loss)]"
                )}
              >
                {pnl >= 0 ? "+" : ""}${pnl.toFixed(2)} ({pnlPct}%)
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Gauge grid */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <ComplianceGauge
          label="Daily Loss"
          percentage={compliance.dailyLossUsedPct}
          type="risk"
          subtitle={`$${Math.abs(result.todayPnl).toFixed(2)} used today`}
        />
        <ComplianceGauge
          label="Total Drawdown"
          percentage={compliance.totalLossUsedPct}
          type="risk"
          subtitle={`from $${result.initialBalance.toLocaleString("en-US")} initial`}
        />
        <ComplianceGauge
          label="Profit Target"
          percentage={compliance.profitTargetReachedPct}
          type="target"
          subtitle={`${pnl >= 0 ? "+" : ""}$${pnl.toFixed(2)} earned`}
        />
        <ComplianceGauge
          label="Trading Days"
          percentage={tradingDaysPct}
          type="target"
          subtitle={tradingDaysSub}
        />
      </div>

      {/* Two-column: Alerts + Rules */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ComplianceAlertTimeline alerts={compliance.alerts} />
        <PropRulesCard account={selectedAccount} />
      </div>

      {/* Days remaining / time info */}
      {compliance.daysRemaining !== null && (
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] px-5 py-3">
          <p className="text-[12px] text-[var(--text-muted)]">
            <span className="font-medium text-[var(--text-primary)]">
              {compliance.daysRemaining}
            </span>{" "}
            calendar days remaining
            {selectedAccount.challengeEndDate &&
              ` · Ends ${selectedAccount.challengeEndDate}`}
          </p>
        </div>
      )}
    </div>
  );
}
