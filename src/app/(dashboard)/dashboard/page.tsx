import { StatCard } from "@/components/dashboard/stat-card";
import {
  TrendingUp,
  Target,
  BarChart3,
  ArrowLeftRight,
} from "lucide-react";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getClosedTradesByUserId, getOpenTradesByUserId } from "@/db/queries/trades";
import { getActiveAccountsByUserId } from "@/db/queries/accounts";
import { getActiveAlerts } from "@/db/queries/insights";
import { getJournalEntryByDate } from "@/db/queries/journal";
import { calculateTradeStats, calculatePairStats, calculateSessionStats, toNum } from "@/lib/utils/analytics";
import { calculateCompliance } from "@/lib/utils/prop-firm-rules";
import { detectSession } from "@/lib/utils/forex";
import { ComplianceAlertBanner } from "@/components/dashboard/compliance-alert-banner";
import { AccountSummaryStrip } from "@/components/dashboard/account-summary-strip";
import { OpenPositionsCard } from "@/components/dashboard/open-positions-card";
import { SessionTimeline } from "@/components/dashboard/session-timeline";
import { TradingPerformanceCard } from "@/components/dashboard/trading-performance-card";
import { JournalPromptCard } from "@/components/dashboard/journal-prompt-card";
import { AiIntelCard } from "@/components/dashboard/ai-intel-card";
import { EaSetupCard } from "@/components/dashboard/ea-setup-card";
import type { Account, Trade } from "@/types";

const SESSION_LABELS: Record<string, string> = {
  asian: "Asian Session",
  london_open: "London Open",
  london: "London Session",
  overlap: "London/NY Overlap",
  new_york: "New York Session",
  off_hours: "Off Hours",
};

function getTodayDateStr(): string {
  return new Date().toISOString().slice(0, 10);
}

function isTodayUTC(date: Date | null): boolean {
  if (!date) return false;
  return new Date(date).toISOString().slice(0, 10) === getTodayDateStr();
}

function computeCurrentStreak(
  trades: Trade[],
): { type: "win" | "loss" | "none"; count: number } {
  const sorted = trades
    .filter((t) => t.closedAt)
    .sort(
      (a, b) =>
        new Date(b.closedAt!).getTime() - new Date(a.closedAt!).getTime(),
    );

  if (sorted.length === 0) return { type: "none", count: 0 };

  const firstPnl = toNum(sorted[0].profitLoss);
  const streakType = firstPnl > 0 ? "win" : "loss";
  let count = 0;

  for (const t of sorted) {
    const pnl = toNum(t.profitLoss);
    const isWin = pnl > 0;
    if ((streakType === "win" && isWin) || (streakType === "loss" && !isWin)) {
      count++;
    } else {
      break;
    }
  }

  if (count <= 1) return { type: "none", count: 0 };
  return { type: streakType, count };
}

function computeWeekComparison(trades: Trade[]) {
  const now = new Date();
  const utcDay = now.getUTCDay();
  // Monday-based week: days since Monday
  const daysSinceMonday = utcDay === 0 ? 6 : utcDay - 1;

  const thisMonday = new Date(
    Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate() - daysSinceMonday,
    ),
  );
  const lastMonday = new Date(thisMonday.getTime() - 7 * 86400000);

  const thisMondayStr = thisMonday.toISOString().slice(0, 10);
  const lastMondayStr = lastMonday.toISOString().slice(0, 10);
  const todayStr = now.toISOString().slice(0, 10);

  let thisWeekPnl = 0;
  let thisWeekTrades = 0;
  let lastWeekPnl = 0;
  let lastWeekTrades = 0;

  for (const t of trades) {
    if (!t.closedAt) continue;
    const closeDate = new Date(t.closedAt).toISOString().slice(0, 10);

    if (closeDate >= thisMondayStr && closeDate <= todayStr) {
      thisWeekPnl += toNum(t.profitLoss);
      thisWeekTrades++;
    } else if (closeDate >= lastMondayStr && closeDate < thisMondayStr) {
      lastWeekPnl += toNum(t.profitLoss);
      lastWeekTrades++;
    }
  }

  return { thisWeekPnl, lastWeekPnl, thisWeekTrades, lastWeekTrades };
}

function computeAccountCompliance(
  account: Account,
  closedTrades: Trade[],
  openTrades: Trade[],
) {
  const accountTrades = closedTrades.filter((t) => t.accountId === account.id);
  const accountOpenTrades = openTrades.filter((t) => t.accountId === account.id);
  const todayStr = getTodayDateStr();

  const todayPnl = accountTrades
    .filter((t) => t.closedAt && new Date(t.closedAt).toISOString().slice(0, 10) === todayStr)
    .reduce((sum, t) => sum + toNum(t.profitLoss), 0);

  const openPositionPnl = accountOpenTrades.reduce(
    (sum, t) => sum + toNum(t.profitLoss),
    0,
  );

  const tradingDays = new Set(
    accountTrades
      .filter((t) => t.closedAt)
      .map((t) => new Date(t.closedAt!).toISOString().slice(0, 10)),
  ).size;

  const initialBalance = toNum(account.initialBalance);
  const currentBalance = toNum(account.currentBalance) || initialBalance;
  const highWaterMark = Math.max(
    initialBalance,
    currentBalance,
    ...accountTrades.map(() => currentBalance),
  );

  return calculateCompliance({
    rules: {
      maxDailyLossPct: toNum(account.maxDailyLossPct) || 5,
      maxDailyLossAmount: account.maxDailyLossAmount ? toNum(account.maxDailyLossAmount) : undefined,
      maxTotalLossPct: toNum(account.maxTotalLossPct) || 10,
      maxTotalLossAmount: account.maxTotalLossAmount ? toNum(account.maxTotalLossAmount) : undefined,
      profitTargetPct: toNum(account.profitTargetPct) || 0,
      profitTargetAmount: account.profitTargetAmount ? toNum(account.profitTargetAmount) : undefined,
      minTradingDays: account.minTradingDays,
      maxTradingDays: account.maxTradingDays,
      allowWeekendHolding: account.allowWeekendHolding ?? true,
      allowNewsTrading: account.allowNewsTrading ?? true,
      maxLotSize: account.maxLotSize ? toNum(account.maxLotSize) : undefined,
    },
    initialBalance,
    currentBalance,
    highWaterMark,
    todayPnl,
    tradingDayCount: tradingDays,
    challengeStartDate: account.challengeStartDate ? new Date(account.challengeStartDate) : null,
    challengeEndDate: account.challengeEndDate ? new Date(account.challengeEndDate) : null,
    openPositionPnl,
  });
}

export default async function DashboardPage() {
  let closedTrades: Trade[] = [];
  let openTrades: Trade[] = [];
  let accounts: Account[] = [];
  let alerts: Awaited<ReturnType<typeof getActiveAlerts>> = [];
  let journalEntry: Awaited<ReturnType<typeof getJournalEntryByDate>> = undefined;

  const todayStr = getTodayDateStr();

  try {
    const { userId: clerkId } = await auth();
    if (clerkId) {
      const user = await db.query.users.findFirst({
        where: eq(users.clerkId, clerkId),
      });
      if (user) {
        const [ct, ot, accts, al, je] = await Promise.all([
          getClosedTradesByUserId(user.id),
          getOpenTradesByUserId(user.id),
          getActiveAccountsByUserId(user.id),
          getActiveAlerts(user.id, 5),
          getJournalEntryByDate(user.id, todayStr),
        ]);
        closedTrades = ct;
        openTrades = ot;
        accounts = accts;
        alerts = al;
        journalEntry = je;
      }
    }
  } catch {
    // DB not available — show empty state
  }

  // Today's closed trades
  const todayClosedTrades = closedTrades.filter((t) => isTodayUTC(t.closedAt));
  const todayStats = calculateTradeStats(todayClosedTrades);
  // Per-account today P&L
  const accountTodayPnl: Record<string, number> = {};
  for (const t of todayClosedTrades) {
    accountTodayPnl[t.accountId] = (accountTodayPnl[t.accountId] ?? 0) + toNum(t.profitLoss);
  }

  // Compliance for prop firm accounts
  const complianceResults: Record<string, { dailyLossUsedPct: number }> = {};
  for (const account of accounts) {
    if (account.accountType === "prop_challenge" || account.accountType === "prop_funded") {
      const compliance = computeAccountCompliance(account, closedTrades, openTrades);
      complianceResults[account.id] = {
        dailyLossUsedPct: compliance.dailyLossUsedPct,
      };
    }
  }

  const recentTrades = closedTrades.slice(0, 5);

  // Performance computations
  const currentStreak = computeCurrentStreak(closedTrades);
  const pairStats = calculatePairStats(closedTrades);
  const bestPair = pairStats.filter((p) => p.tradeCount >= 3).sort((a, b) => b.totalPnl - a.totalPnl)[0] ?? null;
  const sessionStats = calculateSessionStats(closedTrades);
  const bestSession = sessionStats.filter((s) => s.tradeCount >= 3).sort((a, b) => b.totalPnl - a.totalPnl)[0] ?? null;
  const weekComparison = computeWeekComparison(closedTrades);

  // Current session
  const now = new Date();
  const currentSession = detectSession(now);
  const utcDay = now.getUTCDay();
  const utcHour = now.getUTCHours();
  const isWeekend =
    (utcDay === 5 && utcHour >= 21) ||
    utcDay === 6 ||
    (utcDay === 0 && utcHour < 21);
  const sessionLabel = isWeekend
    ? "Market Closed"
    : (SESSION_LABELS[currentSession] ?? currentSession);

  // Format today's date
  const formattedDate = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="space-y-5 animate-fade-up">
      {/* Page header */}
      <div>
        <h1 className="text-[20px] font-bold tracking-tight text-[var(--text-primary)]">
          Command Center
        </h1>
        <p className="mt-0.5 text-[13px] text-[var(--text-muted)]">
          {formattedDate} &middot; {sessionLabel}
        </p>
      </div>

      {/* EA setup card for new users */}
      {closedTrades.length === 0 && accounts.length === 0 && (
        <EaSetupCard />
      )}

      {/* Compliance alerts */}
      {alerts.length > 0 && (
        <ComplianceAlertBanner
          alerts={alerts.map((a) => ({
            id: a.id,
            severity: a.severity,
            content: a.content,
            account: a.account ? { id: a.account.id, name: a.account.name } : null,
            createdAt: a.createdAt,
          }))}
        />
      )}

      {/* Account summary strip */}
      <AccountSummaryStrip
        accounts={accounts}
        accountTodayPnl={accountTodayPnl}
        complianceResults={complianceResults}
      />

      {/* Today's stat cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          title="Today's P&L"
          value={
            todayStats.totalTrades > 0
              ? `${todayStats.totalPnl >= 0 ? "+" : ""}$${todayStats.totalPnl.toFixed(2)}`
              : "$0.00"
          }
          change={
            todayStats.totalTrades > 0
              ? `${todayStats.wins}W / ${todayStats.losses}L`
              : "No trades today"
          }
          changeType={
            todayStats.totalTrades > 0
              ? todayStats.totalPnl >= 0
                ? "positive"
                : "negative"
              : "neutral"
          }
          icon={TrendingUp}
          accent="var(--color-profit)"
        />
        <StatCard
          title="Trades Today"
          value={todayStats.totalTrades.toString()}
          change={
            todayStats.totalTrades > 0
              ? `${todayStats.totalPips >= 0 ? "+" : ""}${todayStats.totalPips.toFixed(1)} pips`
              : "No trades today"
          }
          changeType={
            todayStats.totalTrades > 0
              ? todayStats.totalPips >= 0
                ? "positive"
                : "negative"
              : "neutral"
          }
          icon={BarChart3}
          accent="var(--session-london)"
        />
        <StatCard
          title="Open Positions"
          value={openTrades.length.toString()}
          change={
            openTrades.length > 0
              ? `${openTrades.length} active trade${openTrades.length === 1 ? "" : "s"}`
              : "No open positions"
          }
          changeType="neutral"
          icon={ArrowLeftRight}
          accent="var(--brand-primary)"
        />
        <StatCard
          title="Win Rate Today"
          value={
            todayStats.totalTrades > 0
              ? `${todayStats.winRate.toFixed(0)}%`
              : "0%"
          }
          change={
            todayStats.totalTrades > 0
              ? `PF: ${todayStats.profitFactor === Infinity ? "∞" : todayStats.profitFactor.toFixed(2)}`
              : "No trades today"
          }
          changeType={
            todayStats.totalTrades > 0
              ? todayStats.winRate >= 50
                ? "positive"
                : "negative"
              : "neutral"
          }
          icon={Target}
          accent="var(--session-newyork)"
        />
      </div>

      {/* Session Timeline */}
      <SessionTimeline isWeekend={isWeekend} />

      {/* AI Intelligence */}
      <AiIntelCard totalTrades={closedTrades.length} />

      {/* Three-column grid */}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[2fr_1fr_1fr]">
        <OpenPositionsCard openTrades={openTrades} recentTrades={recentTrades} />
        <TradingPerformanceCard
          currentStreak={currentStreak}
          bestPair={bestPair ? { symbol: bestPair.symbol, totalPnl: bestPair.totalPnl, winRate: bestPair.winRate, tradeCount: bestPair.tradeCount } : null}
          bestSession={bestSession ? { session: bestSession.session, totalPnl: bestSession.totalPnl, winRate: bestSession.winRate, tradeCount: bestSession.tradeCount } : null}
          weekComparison={weekComparison}
          totalTrades={closedTrades.length}
        />
        <JournalPromptCard journalEntry={journalEntry} />
      </div>

    </div>
  );
}
