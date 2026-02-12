export interface PropFirmRules {
  maxDailyLossPct: number;
  maxDailyLossAmount?: number;
  maxTotalLossPct: number;
  maxTotalLossAmount?: number;
  profitTargetPct: number;
  profitTargetAmount?: number;
  minTradingDays: number | null;
  maxTradingDays: number | null;
  allowWeekendHolding: boolean;
  allowNewsTrading: boolean;
  maxLotSize?: number;
}

export interface ComplianceStatus {
  isCompliant: boolean;
  dailyLossUsedPct: number;
  totalLossUsedPct: number;
  profitTargetReachedPct: number;
  tradingDays: number;
  daysRemaining: number | null;
  alerts: ComplianceAlert[];
}

export interface ComplianceAlert {
  type:
    | "daily_loss"
    | "total_loss"
    | "profit_target"
    | "time_limit"
    | "lot_size";
  severity: "info" | "warning" | "critical";
  message: string;
}

export const PROP_FIRM_PRESETS: Record<
  string,
  PropFirmRules & { firmName: string; planName: string }
> = {
  ftmo_challenge: {
    firmName: "FTMO",
    planName: "Challenge (Phase 1)",
    maxDailyLossPct: 5,
    maxTotalLossPct: 10,
    profitTargetPct: 10,
    minTradingDays: 4,
    maxTradingDays: null,
    allowWeekendHolding: true,
    allowNewsTrading: true,
  },
  ftmo_verification: {
    firmName: "FTMO",
    planName: "Verification (Phase 2)",
    maxDailyLossPct: 5,
    maxTotalLossPct: 10,
    profitTargetPct: 5,
    minTradingDays: 4,
    maxTradingDays: null,
    allowWeekendHolding: true,
    allowNewsTrading: true,
  },
  ftmo_funded: {
    firmName: "FTMO",
    planName: "Funded Account",
    maxDailyLossPct: 5,
    maxTotalLossPct: 10,
    profitTargetPct: 0,
    minTradingDays: null,
    maxTradingDays: null,
    allowWeekendHolding: true,
    allowNewsTrading: true,
  },
  mff_evaluation: {
    firmName: "MyFundedFX",
    planName: "Evaluation",
    maxDailyLossPct: 5,
    maxTotalLossPct: 12,
    profitTargetPct: 8,
    minTradingDays: 5,
    maxTradingDays: null,
    allowWeekendHolding: false,
    allowNewsTrading: false,
  },
  mff_verification: {
    firmName: "MyFundedFX",
    planName: "Verification",
    maxDailyLossPct: 5,
    maxTotalLossPct: 12,
    profitTargetPct: 5,
    minTradingDays: 5,
    maxTradingDays: null,
    allowWeekendHolding: false,
    allowNewsTrading: false,
  },
  tft_challenge: {
    firmName: "The Funded Trader",
    planName: "Standard Challenge",
    maxDailyLossPct: 5,
    maxTotalLossPct: 10,
    profitTargetPct: 10,
    minTradingDays: 3,
    maxTradingDays: 35,
    allowWeekendHolding: true,
    allowNewsTrading: true,
  },
  e8_challenge: {
    firmName: "E8 Funding",
    planName: "E8 Track",
    maxDailyLossPct: 5,
    maxTotalLossPct: 8,
    profitTargetPct: 8,
    minTradingDays: null,
    maxTradingDays: null,
    allowWeekendHolding: true,
    allowNewsTrading: true,
  },
  funded_next_evaluation: {
    firmName: "FundedNext",
    planName: "Evaluation",
    maxDailyLossPct: 5,
    maxTotalLossPct: 10,
    profitTargetPct: 10,
    minTradingDays: 5,
    maxTradingDays: null,
    allowWeekendHolding: true,
    allowNewsTrading: true,
  },
};

/**
 * Calculate compliance status for a prop firm account.
 *
 * IMPORTANT: This is safety-critical. A wrong calculation can cause
 * a trader to violate their rules and fail their challenge ($100-500 lost).
 * Always use the initial balance as the reference for max loss calculations,
 * NOT the current balance (this is how most prop firms calculate it).
 */
export function calculateCompliance(params: {
  rules: PropFirmRules;
  initialBalance: number;
  currentBalance: number;
  highWaterMark: number;
  todayPnl: number;
  tradingDayCount: number;
  challengeStartDate: Date | null;
  challengeEndDate: Date | null;
  openPositionPnl?: number;
}): ComplianceStatus {
  const {
    rules,
    initialBalance,
    currentBalance,
    todayPnl,
    tradingDayCount,
    challengeStartDate,
    challengeEndDate,
    openPositionPnl = 0,
  } = params;

  const alerts: ComplianceAlert[] = [];
  let isCompliant = true;

  // --- Daily Loss Check ---
  const maxDailyLossAmount =
    rules.maxDailyLossAmount ?? initialBalance * (rules.maxDailyLossPct / 100);
  const effectiveDailyLoss = Math.abs(
    Math.min(todayPnl + openPositionPnl, 0)
  );
  const dailyLossUsedPct =
    maxDailyLossAmount > 0
      ? (effectiveDailyLoss / maxDailyLossAmount) * 100
      : 0;

  if (dailyLossUsedPct >= 100) {
    isCompliant = false;
    alerts.push({
      type: "daily_loss",
      severity: "critical",
      message: "Daily loss limit BREACHED!",
    });
  } else if (dailyLossUsedPct >= 80) {
    alerts.push({
      type: "daily_loss",
      severity: "critical",
      message: `Daily loss at ${dailyLossUsedPct.toFixed(1)}% — STOP TRADING today.`,
    });
  } else if (dailyLossUsedPct >= 50) {
    alerts.push({
      type: "daily_loss",
      severity: "warning",
      message: `Daily loss at ${dailyLossUsedPct.toFixed(1)}% — Reduce position size.`,
    });
  }

  // --- Total Loss Check ---
  const maxTotalLossAmount =
    rules.maxTotalLossAmount ?? initialBalance * (rules.maxTotalLossPct / 100);
  const totalLossFromInitial = Math.abs(
    Math.min(currentBalance + openPositionPnl - initialBalance, 0)
  );
  const totalLossUsedPct =
    maxTotalLossAmount > 0
      ? (totalLossFromInitial / maxTotalLossAmount) * 100
      : 0;

  if (totalLossUsedPct >= 100) {
    isCompliant = false;
    alerts.push({
      type: "total_loss",
      severity: "critical",
      message: "Total loss limit BREACHED! Challenge failed.",
    });
  } else if (totalLossUsedPct >= 70) {
    alerts.push({
      type: "total_loss",
      severity: "critical",
      message: `Total drawdown at ${totalLossUsedPct.toFixed(1)}% of limit — High risk.`,
    });
  } else if (totalLossUsedPct >= 40) {
    alerts.push({
      type: "total_loss",
      severity: "warning",
      message: `Total drawdown at ${totalLossUsedPct.toFixed(1)}% of limit.`,
    });
  }

  // --- Profit Target Progress ---
  const profitTargetAmount =
    rules.profitTargetAmount ?? initialBalance * (rules.profitTargetPct / 100);
  const currentProfit = Math.max(currentBalance - initialBalance, 0);
  const profitTargetReachedPct =
    profitTargetAmount > 0 ? (currentProfit / profitTargetAmount) * 100 : 0;

  if (profitTargetReachedPct >= 100) {
    alerts.push({
      type: "profit_target",
      severity: "info",
      message: "Profit target reached!",
    });
  }

  // --- Time Limit Check ---
  let daysRemaining: number | null = null;
  if (challengeEndDate && challengeStartDate) {
    const now = new Date();
    const end = new Date(challengeEndDate);
    daysRemaining = Math.max(
      0,
      Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
    );

    if (daysRemaining === 0) {
      if (profitTargetReachedPct < 100) {
        alerts.push({
          type: "time_limit",
          severity: "critical",
          message: "Challenge period expired.",
        });
      }
    } else if (daysRemaining <= 5) {
      alerts.push({
        type: "time_limit",
        severity: "warning",
        message: `Only ${daysRemaining} days remaining.`,
      });
    }
  }

  return {
    isCompliant,
    dailyLossUsedPct: Math.min(dailyLossUsedPct, 100),
    totalLossUsedPct: Math.min(totalLossUsedPct, 100),
    profitTargetReachedPct: Math.min(profitTargetReachedPct, 100),
    tradingDays: tradingDayCount,
    daysRemaining,
    alerts,
  };
}
