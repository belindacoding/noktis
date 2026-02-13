import { type InferSelectModel } from "drizzle-orm";
import type { accounts } from "@/db/schema";
import { getClosedTradesByAccountId } from "@/db/queries/trades";
import { toNum } from "./analytics";
import {
  calculateCompliance,
  type ComplianceStatus,
  type PropFirmRules,
} from "./prop-firm-rules";

type Account = InferSelectModel<typeof accounts>;

export interface AccountComplianceResult {
  accountId: string;
  accountName: string;
  propFirm: string | null;
  propPhase: string | null;
  initialBalance: number;
  currentBalance: number;
  todayPnl: number;
  highWaterMark: number;
  tradingDayCount: number;
  compliance: ComplianceStatus;
}

/**
 * Orchestrator: takes an account record and computes full compliance status.
 *
 * 1. Fetches closed trades for the account
 * 2. Computes todayPnl, tradingDayCount, highWaterMark from trade history
 * 3. Extracts PropFirmRules from account fields
 * 4. Calls calculateCompliance()
 */
export async function computeAccountCompliance(
  account: Account
): Promise<AccountComplianceResult> {
  const trades = await getClosedTradesByAccountId(account.id);

  const initialBalance = toNum(account.initialBalance);
  const currentBalance = toNum(account.currentBalance ?? account.initialBalance);

  // Today's PnL: sum profitLoss of trades closed today (UTC)
  const todayStr = new Date().toISOString().slice(0, 10);
  const todayPnl = trades
    .filter((t) => t.closedAt && new Date(t.closedAt).toISOString().slice(0, 10) === todayStr)
    .reduce((sum, t) => sum + toNum(t.profitLoss), 0);

  // Trading day count: unique UTC dates from closedAt
  const tradingDays = new Set(
    trades
      .filter((t) => t.closedAt)
      .map((t) => new Date(t.closedAt!).toISOString().slice(0, 10))
  );
  const tradingDayCount = tradingDays.size;

  // High water mark: iterate trades chronologically, track max running balance
  const chronological = trades
    .filter((t) => t.closedAt)
    .sort((a, b) => new Date(a.closedAt!).getTime() - new Date(b.closedAt!).getTime());

  let runningBalance = initialBalance;
  let highWaterMark = initialBalance;
  for (const trade of chronological) {
    runningBalance += toNum(trade.profitLoss);
    if (runningBalance > highWaterMark) {
      highWaterMark = runningBalance;
    }
  }

  // Extract PropFirmRules from account fields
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
    currentBalance,
    highWaterMark,
    todayPnl,
    tradingDayCount,
    challengeStartDate: account.challengeStartDate
      ? new Date(account.challengeStartDate)
      : null,
    challengeEndDate: account.challengeEndDate
      ? new Date(account.challengeEndDate)
      : null,
  });

  return {
    accountId: account.id,
    accountName: account.name,
    propFirm: account.propFirm,
    propPhase: account.propPhase,
    initialBalance,
    currentBalance,
    todayPnl,
    highWaterMark,
    tradingDayCount,
    compliance,
  };
}
