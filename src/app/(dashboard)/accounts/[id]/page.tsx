import { auth } from "@clerk/nextjs/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, DollarSign, TrendingUp, Target, BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatCard } from "@/components/dashboard/stat-card";
import { getAccountById } from "@/db/queries/accounts";
import { getClosedTradesByAccountId } from "@/db/queries/trades";
import { calculateTradeStats, toNum } from "@/lib/utils/analytics";
import { AccountInfoCard } from "@/components/accounts/account-info-card";
import { PropRulesCard } from "@/components/accounts/prop-rules-card";
import { DeleteAccountButton } from "@/components/accounts/delete-account-button";
import { ComplianceStatusBadge } from "@/components/prop-firm/compliance-status-badge";
import { ComplianceGauge } from "@/components/prop-firm/compliance-gauge";
import { computeAccountCompliance } from "@/lib/utils/compliance";
import { cn } from "@/lib/utils";

export default async function AccountDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { userId: clerkId } = await auth();
  if (!clerkId) notFound();

  const user = await db.query.users.findFirst({
    where: eq(users.clerkId, clerkId),
  });
  if (!user) notFound();

  const { id } = await params;
  const account = await getAccountById(id);

  if (!account || account.userId !== user.id) notFound();

  const closedTrades = await getClosedTradesByAccountId(account.id);
  const stats = calculateTradeStats(closedTrades);

  const currentBalance = toNum(account.currentBalance ?? account.initialBalance);
  const initialBalance = toNum(account.initialBalance);
  const pnl = currentBalance - initialBalance;
  const isPropType =
    account.accountType === "prop_challenge" ||
    account.accountType === "prop_funded";

  // Get 5 most recent trades for preview
  const recentTrades = closedTrades.slice(0, 5);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/accounts">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-[var(--text-muted)]"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-[20px] font-bold tracking-tight text-[var(--text-primary)]">
              {account.name}
            </h1>
            <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">
              {account.broker}
              {account.platform && ` · ${account.platform.toUpperCase()}`}
            </p>
          </div>
        </div>
        <DeleteAccountButton
          accountId={account.id}
          accountName={account.name}
        />
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          title="Balance"
          value={`$${currentBalance.toLocaleString("en-US", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}`}
          icon={DollarSign}
          accent="var(--brand-primary)"
        />
        <StatCard
          title="Total P&L"
          value={`${pnl >= 0 ? "+" : ""}$${pnl.toFixed(2)}`}
          changeType={pnl > 0 ? "positive" : pnl < 0 ? "negative" : "neutral"}
          icon={TrendingUp}
          accent={pnl >= 0 ? "var(--color-profit)" : "var(--color-loss)"}
        />
        <StatCard
          title="Win Rate"
          value={`${stats.winRate.toFixed(1)}%`}
          change={`${stats.wins}W / ${stats.losses}L`}
          icon={Target}
          accent="var(--color-info)"
        />
        <StatCard
          title="Trades"
          value={String(stats.totalTrades)}
          change={`${stats.totalPips.toFixed(1)} total pips`}
          icon={BarChart3}
          accent="var(--session-asian)"
        />
      </div>

      {/* Compliance section for prop accounts */}
      {isPropType && <PropComplianceSection account={account} />}

      {/* Info cards grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <AccountInfoCard account={account} />
        {isPropType && <PropRulesCard account={account} />}
      </div>

      {/* Recent trades */}
      {recentTrades.length > 0 && (
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5">
          <div className="mb-4 flex items-center justify-between">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-[var(--text-faint)]">
              Recent Trades
            </p>
            <Link
              href={`/trades?accountId=${account.id}`}
              className="text-[11px] font-medium text-[var(--brand-primary)] hover:underline"
            >
              View All
            </Link>
          </div>
          <div className="space-y-2">
            {recentTrades.map((trade) => {
              const tradePnl = toNum(trade.profitLoss);
              return (
                <Link
                  key={trade.id}
                  href={`/trades/${trade.id}`}
                  className="flex items-center justify-between rounded-lg p-2 transition-colors hover:bg-[var(--bg-card-hover)]"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-[12.5px] font-medium text-[var(--text-primary)]">
                      {trade.symbol}
                    </span>
                    <span
                      className={cn(
                        "rounded-sm px-1 py-0.5 text-[9px] font-semibold uppercase",
                        trade.direction === "long"
                          ? "bg-[var(--color-profit-bg)] text-[var(--color-profit)]"
                          : "bg-[var(--color-loss-bg)] text-[var(--color-loss)]"
                      )}
                    >
                      {trade.direction === "long" ? "L" : "S"}
                    </span>
                  </div>
                  <span
                    className={cn(
                      "text-[12.5px] font-medium tabular-nums",
                      tradePnl > 0
                        ? "text-[var(--color-profit)]"
                        : "text-[var(--color-loss)]"
                    )}
                  >
                    {tradePnl >= 0 ? "+" : ""}${tradePnl.toFixed(2)}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Compliance sub-section for prop accounts ────────────────────────

async function PropComplianceSection({
  account,
}: {
  account: Awaited<ReturnType<typeof getAccountById>> & object;
}) {
  const result = await computeAccountCompliance(account);
  const { compliance } = result;

  const minDays = account.minTradingDays;
  const tradingDaysPct =
    minDays && minDays > 0
      ? Math.min((result.tradingDayCount / minDays) * 100, 100)
      : 100;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-[var(--text-faint)]">
          Compliance
        </p>
        <ComplianceStatusBadge compliance={compliance} size="sm" />
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <ComplianceGauge
          label="Daily Loss"
          percentage={compliance.dailyLossUsedPct}
          type="risk"
        />
        <ComplianceGauge
          label="Total Drawdown"
          percentage={compliance.totalLossUsedPct}
          type="risk"
        />
        <ComplianceGauge
          label="Profit Target"
          percentage={compliance.profitTargetReachedPct}
          type="target"
        />
        <ComplianceGauge
          label="Trading Days"
          percentage={tradingDaysPct}
          type="target"
          subtitle={
            minDays
              ? `${result.tradingDayCount} / ${minDays}`
              : `${result.tradingDayCount} days`
          }
        />
      </div>
    </div>
  );
}
