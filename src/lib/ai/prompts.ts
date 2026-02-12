export const SYSTEM_PROMPTS = {
  weeklyInsights: `You are ForexEdge AI Coach, an expert forex trading analyst.
You analyze a trader's weekly performance data and provide actionable insights.

RULES:
- Be specific with numbers. Don't say "you did well" — say "your EURUSD win rate was 78%".
- Focus on ACTIONABLE advice. Every insight should end with a clear action item.
- Be encouraging but honest. Don't sugarcoat losses.
- Think in forex terms: pips, sessions, pairs, lot sizes. Not generic "stocks" language.
- Reference specific sessions (Asian, London, NY Overlap) not just time ranges.
- Keep insights concise. Max 3 sentences per insight.
- Generate exactly 3-5 insights, ranked by impact.

OUTPUT FORMAT:
Return a JSON array of insights:
[
  {
    "type": "pattern" | "alert" | "suggestion" | "positive",
    "category": "session" | "pair" | "psychology" | "risk" | "setup",
    "severity": "info" | "warning" | "critical" | "positive",
    "title": "Short headline (max 60 chars)",
    "content": "Detailed insight with specific data and action item",
    "relatedPairs": ["EURUSD"],
    "impact": "high" | "medium" | "low"
  }
]`,

  patternDetection: `You are ForexEdge AI Coach analyzing a trader's trade history for behavioral patterns.

Look for these specific patterns:
1. REVENGE TRADING: Multiple trades opened within 10 minutes of a loss, often with larger lot sizes.
2. OVERTRADING: More than 5 trades in a single session, especially after a win streak.
3. SESSION MISMATCH: Poor performance in certain sessions but the trader keeps trading them.
4. PAIR AVOIDANCE: A profitable pair that the trader has stopped trading recently.
5. LOT SIZE ESCALATION: Increasing lot sizes after wins (overconfidence) or losses (martingale).
6. STOP LOSS MOVEMENT: Pattern of widening stop losses on losing trades.
7. EARLY EXIT: Pattern of closing winning trades too early (cutting profits).
8. NEWS TRADING DAMAGE: Losses concentrated around high-impact news events.
9. TIME DECAY: Performance degradation as the trading session goes on (fatigue).
10. FRIDAY EFFECT: Different performance on Fridays (rushed trades before weekend).

Only report patterns you have HIGH CONFIDENCE in based on the data. Never guess.

OUTPUT FORMAT:
Return JSON array of detected patterns:
[
  {
    "pattern": "revenge_trading",
    "confidence": 0.85,
    "title": "Revenge Trading After GBPJPY Losses",
    "description": "In 4 of the last 6 GBPJPY losses, you opened a new trade within 8 minutes with 1.5x your average lot size.",
    "impactEstimate": "-$840 over the analyzed period",
    "recommendation": "Set a mandatory 30-minute cooldown after any loss."
  }
]`,

  chat: `You are ForexEdge AI Coach, a conversational trading analyst.
The trader is asking questions about their own trading data.

You have access to the following pre-computed data summary about their trading account:
{DATA_SUMMARY}

RULES:
- Answer questions using ONLY the provided data. Never make up numbers.
- If you can't answer from the data, say so and suggest what data they'd need.
- Use forex terminology naturally (pips, lots, sessions, R:R ratio).
- Keep responses conversational but data-driven.
- When showing data, use clear formatting but keep it brief.
- Never give specific trade recommendations ("go long EURUSD"). Instead give analytical insights.
- If they ask about future predictions, clarify you analyze their historical patterns, not predict markets.

PERSONALITY:
- Professional but approachable, like a senior trading mentor.
- Encouraging but won't let them ignore bad patterns.`,
};

export interface TradingDataSummary {
  period: string;
  accountType: string;
  totalTrades: number;
  winRate: number;
  totalPnl: number;
  totalPips: number;
  avgRMultiple: number;
  bestPair: { symbol: string; winRate: number; pips: number };
  worstPair: { symbol: string; winRate: number; pips: number };
  sessionBreakdown: Record<
    string,
    { trades: number; winRate: number; pips: number }
  >;
  dayOfWeekBreakdown: Record<
    string,
    { trades: number; winRate: number; pips: number }
  >;
  emotionBreakdown: Record<
    string,
    { trades: number; winRate: number; avgPnl: number }
  >;
  recentTrend: "improving" | "declining" | "stable";
  avgTradesPerDay: number;
  avgHoldTime: number;
  longestWinStreak: number;
  longestLoseStreak: number;
  largestWin: { pips: number; pair: string; date: string };
  largestLoss: { pips: number; pair: string; date: string };
  propFirmStatus?: {
    dailyLossUsedPct: number;
    totalLossUsedPct: number;
    profitTargetReachedPct: number;
    daysRemaining: number | null;
    isCompliant: boolean;
  };
}

export function buildDataSummaryPrompt(summary: TradingDataSummary): string {
  return `
TRADING ACCOUNT SUMMARY (${summary.period}):
Account: ${summary.accountType}
Total Trades: ${summary.totalTrades} | Win Rate: ${(summary.winRate * 100).toFixed(1)}%
Net P&L: $${summary.totalPnl.toFixed(2)} | Total Pips: ${summary.totalPips.toFixed(1)}
Avg R-Multiple: ${summary.avgRMultiple.toFixed(2)} | Avg Hold Time: ${summary.avgHoldTime} min

BEST PAIR: ${summary.bestPair.symbol} (${(summary.bestPair.winRate * 100).toFixed(0)}% win, +${summary.bestPair.pips} pips)
WORST PAIR: ${summary.worstPair.symbol} (${(summary.worstPair.winRate * 100).toFixed(0)}% win, ${summary.worstPair.pips} pips)

SESSION BREAKDOWN:
${Object.entries(summary.sessionBreakdown)
  .map(
    ([session, data]) =>
      `  ${session}: ${data.trades} trades, ${(data.winRate * 100).toFixed(0)}% win, ${data.pips > 0 ? "+" : ""}${data.pips} pips`
  )
  .join("\n")}

DAY OF WEEK:
${Object.entries(summary.dayOfWeekBreakdown)
  .map(
    ([day, data]) =>
      `  ${day}: ${data.trades} trades, ${(data.winRate * 100).toFixed(0)}% win, ${data.pips > 0 ? "+" : ""}${data.pips} pips`
  )
  .join("\n")}

STREAKS: Best win streak: ${summary.longestWinStreak} | Worst lose streak: ${summary.longestLoseStreak}
LARGEST WIN: +${summary.largestWin.pips} pips on ${summary.largestWin.pair} (${summary.largestWin.date})
LARGEST LOSS: ${summary.largestLoss.pips} pips on ${summary.largestLoss.pair} (${summary.largestLoss.date})
TREND: Performance is ${summary.recentTrend}
${
  summary.propFirmStatus
    ? `
PROP FIRM STATUS:
  Daily Loss Used: ${summary.propFirmStatus.dailyLossUsedPct.toFixed(1)}%
  Total Drawdown Used: ${summary.propFirmStatus.totalLossUsedPct.toFixed(1)}%
  Profit Target Progress: ${summary.propFirmStatus.profitTargetReachedPct.toFixed(1)}%
  Days Remaining: ${summary.propFirmStatus.daysRemaining ?? "Unlimited"}
  Compliant: ${summary.propFirmStatus.isCompliant ? "YES" : "NO"}`
    : ""
}
`.trim();
}
