import { NextResponse } from "next/server";
import { getAllActiveAccounts } from "@/db/queries/accounts";
import { getClosedTradesByAccountId } from "@/db/queries/trades";
import { getLatestSnapshot, upsertDailySnapshot } from "@/db/queries/analytics";
import { toNum } from "@/lib/utils/analytics";
import {
  calculateCompliance,
  type PropFirmRules,
} from "@/lib/utils/prop-firm-rules";

export const maxDuration = 60;

export async function GET(request: Request) {
  // Verify cron secret
  const authHeader = request.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;

  if (!cronSecret) {
    return NextResponse.json(
      { error: "CRON_SECRET not configured" },
      { status: 500 }
    );
  }

  if (authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const accounts = await getAllActiveAccounts();

    // Yesterday's date in UTC (YYYY-MM-DD)
    const now = new Date();
    const yesterday = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 1)
    );
    const yesterdayStr = yesterday.toISOString().slice(0, 10);

    let snapshotsCreated = 0;
    let snapshotsSkipped = 0;
    const errors: { accountId: string; error: string }[] = [];

    for (const account of accounts) {
      try {
        const snapshot = await buildSnapshot(account, yesterdayStr);
        await upsertDailySnapshot(snapshot);
        snapshotsCreated++;
      } catch (err) {
        snapshotsSkipped++;
        errors.push({
          accountId: account.id,
          error: err instanceof Error ? err.message : "Unknown error",
        });
      }
    }

    return NextResponse.json({
      data: {
        date: yesterdayStr,
        accountsProcessed: accounts.length,
        snapshotsCreated,
        snapshotsSkipped,
        errors: errors.length > 0 ? errors : undefined,
      },
      meta: { timestamp: new Date().toISOString() },
    });
  } catch (error) {
    console.error("Daily snapshots cron error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

async function buildSnapshot(
  account: Awaited<ReturnType<typeof getAllActiveAccounts>>[number],
  dateStr: string
) {
  const initialBalance = toNum(account.initialBalance);

  // Get previous day's snapshot for starting balance
  const prevSnapshot = await getLatestSnapshot(account.id);
  const startingBalance =
    prevSnapshot && prevSnapshot.date < dateStr
      ? toNum(prevSnapshot.endingBalance)
      : initialBalance;

  // Get all closed trades for this account
  const allTrades = await getClosedTradesByAccountId(account.id);

  // Filter to trades closed on the target date
  const dayTrades = allTrades.filter((t) => {
    if (!t.closedAt) return false;
    return new Date(t.closedAt).toISOString().slice(0, 10) === dateStr;
  });

  // Daily stats
  const dailyPnl = dayTrades.reduce((sum, t) => sum + toNum(t.profitLoss), 0);
  const tradeCount = dayTrades.length;
  const winCount = dayTrades.filter((t) => toNum(t.profitLoss) > 0).length;
  const lossCount = tradeCount - winCount;
  const totalPips = dayTrades.reduce((sum, t) => sum + toNum(t.pips), 0);
  const totalLots = dayTrades.reduce((sum, t) => sum + toNum(t.lotSize), 0);

  const endingBalance = startingBalance + dailyPnl;
  const dailyPnlPct =
    startingBalance > 0 ? (dailyPnl / startingBalance) * 100 : 0;

  // High water mark: max of previous HWM and ending balance
  const prevHwm = prevSnapshot ? toNum(prevSnapshot.highWaterMark) : initialBalance;
  const highWaterMark = Math.max(prevHwm, endingBalance);

  // Drawdown from HWM
  const drawdown = Math.max(0, highWaterMark - endingBalance);
  const drawdownPct = initialBalance > 0 ? (drawdown / initialBalance) * 100 : 0;

  // Compliance fields (prop firm accounts only)
  let dailyLossUsedPct: string | undefined;
  let totalLossUsedPct: string | undefined;
  let profitTargetReachedPct: string | undefined;
  let isCompliant = true;
  let complianceNotes: string | undefined;

  const isPropAccount =
    account.accountType === "prop_challenge" ||
    account.accountType === "prop_funded";

  if (isPropAccount) {
    // Count unique trading days up to and including this date
    const tradingDays = new Set(
      allTrades
        .filter(
          (t) =>
            t.closedAt &&
            new Date(t.closedAt).toISOString().slice(0, 10) <= dateStr
        )
        .map((t) => new Date(t.closedAt!).toISOString().slice(0, 10))
    );

    const rules: PropFirmRules = {
      maxDailyLossPct: toNum(account.maxDailyLossPct) || 5,
      maxDailyLossAmount: account.maxDailyLossAmount
        ? toNum(account.maxDailyLossAmount)
        : undefined,
      maxTotalLossPct: toNum(account.maxTotalLossPct) || 10,
      maxTotalLossAmount: account.maxTotalLossAmount
        ? toNum(account.maxTotalLossAmount)
        : undefined,
      profitTargetPct: toNum(account.profitTargetPct) || 0,
      profitTargetAmount: account.profitTargetAmount
        ? toNum(account.profitTargetAmount)
        : undefined,
      minTradingDays: account.minTradingDays,
      maxTradingDays: account.maxTradingDays,
      allowWeekendHolding: account.allowWeekendHolding ?? true,
      allowNewsTrading: account.allowNewsTrading ?? true,
      maxLotSize: account.maxLotSize ? toNum(account.maxLotSize) : undefined,
    };

    const compliance = calculateCompliance({
      rules,
      initialBalance,
      currentBalance: endingBalance,
      highWaterMark,
      todayPnl: dailyPnl,
      tradingDayCount: tradingDays.size,
      challengeStartDate: account.challengeStartDate
        ? new Date(account.challengeStartDate)
        : null,
      challengeEndDate: account.challengeEndDate
        ? new Date(account.challengeEndDate)
        : null,
    });

    dailyLossUsedPct = compliance.dailyLossUsedPct.toFixed(2);
    totalLossUsedPct = compliance.totalLossUsedPct.toFixed(2);
    profitTargetReachedPct = compliance.profitTargetReachedPct.toFixed(2);
    isCompliant = compliance.isCompliant;

    if (compliance.alerts.length > 0) {
      complianceNotes = compliance.alerts.map((a) => a.message).join("; ");
    }
  }

  return {
    userId: account.userId,
    accountId: account.id,
    date: dateStr,
    startingBalance: startingBalance.toFixed(2),
    endingBalance: endingBalance.toFixed(2),
    highWaterMark: highWaterMark.toFixed(2),
    dailyPnl: dailyPnl.toFixed(2),
    dailyPnlPct: dailyPnlPct.toFixed(4),
    tradeCount,
    winCount,
    lossCount,
    totalPips: totalPips.toFixed(2),
    totalLots: totalLots.toFixed(2),
    maxDrawdown: drawdown.toFixed(2),
    maxDrawdownPct: drawdownPct.toFixed(4),
    dailyLossUsedPct,
    totalLossUsedPct,
    profitTargetReachedPct,
    isCompliant,
    complianceNotes,
  };
}
