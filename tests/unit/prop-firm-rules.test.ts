import { describe, it, expect } from "vitest";
import {
  calculateCompliance,
  PROP_FIRM_PRESETS,
  type PropFirmRules,
} from "@/lib/utils/prop-firm-rules";

// Default FTMO Challenge rules for convenience
const ftmoRules: PropFirmRules = {
  maxDailyLossPct: 5,
  maxTotalLossPct: 10,
  profitTargetPct: 10,
  minTradingDays: 4,
  maxTradingDays: null,
  allowWeekendHolding: true,
  allowNewsTrading: true,
};

function makeParams(overrides: Record<string, unknown> = {}) {
  return {
    rules: ftmoRules,
    initialBalance: 100_000,
    currentBalance: 100_000,
    highWaterMark: 100_000,
    todayPnl: 0,
    tradingDayCount: 0,
    challengeStartDate: null as Date | null,
    challengeEndDate: null as Date | null,
    openPositionPnl: 0,
    ...overrides,
  };
}

describe("PROP_FIRM_PRESETS", () => {
  it("has FTMO Challenge defaults", () => {
    const preset = PROP_FIRM_PRESETS["ftmo_challenge"];
    expect(preset).toBeDefined();
    expect(preset.maxDailyLossPct).toBe(5);
    expect(preset.maxTotalLossPct).toBe(10);
    expect(preset.profitTargetPct).toBe(10);
    expect(preset.minTradingDays).toBe(4);
    expect(preset.maxTradingDays).toBeNull();
  });
});

describe("calculateCompliance", () => {
  // ── Daily Loss ──────────────────────────────────────────────

  describe("daily loss", () => {
    it("0% used when todayPnl is zero", () => {
      const result = calculateCompliance(makeParams({ todayPnl: 0 }));
      expect(result.dailyLossUsedPct).toBe(0);
      expect(result.isCompliant).toBe(true);
      expect(result.alerts.filter((a) => a.type === "daily_loss")).toHaveLength(0);
    });

    it("positive PnL produces 0% daily loss used", () => {
      const result = calculateCompliance(makeParams({ todayPnl: 1000 }));
      expect(result.dailyLossUsedPct).toBe(0);
    });

    it("49% daily loss used — no alerts", () => {
      // 5% of 100k = $5000 max daily loss. 49% of $5000 = $2450 loss
      const result = calculateCompliance(makeParams({ todayPnl: -2450 }));
      expect(result.dailyLossUsedPct).toBeCloseTo(49, 0);
      expect(result.isCompliant).toBe(true);
      expect(result.alerts.filter((a) => a.type === "daily_loss")).toHaveLength(0);
    });

    it("50% daily loss used — warning alert", () => {
      // 50% of $5000 = $2500 loss
      const result = calculateCompliance(makeParams({ todayPnl: -2500 }));
      expect(result.dailyLossUsedPct).toBe(50);
      expect(result.isCompliant).toBe(true);
      const alerts = result.alerts.filter((a) => a.type === "daily_loss");
      expect(alerts).toHaveLength(1);
      expect(alerts[0].severity).toBe("warning");
    });

    it("80% daily loss used — critical alert", () => {
      // 80% of $5000 = $4000 loss
      const result = calculateCompliance(makeParams({ todayPnl: -4000 }));
      expect(result.dailyLossUsedPct).toBe(80);
      expect(result.isCompliant).toBe(true); // still compliant, just critical warning
      const alerts = result.alerts.filter((a) => a.type === "daily_loss");
      expect(alerts).toHaveLength(1);
      expect(alerts[0].severity).toBe("critical");
    });

    it("100% daily loss — breach, not compliant", () => {
      // 100% of $5000 = $5000 loss
      const result = calculateCompliance(makeParams({ todayPnl: -5000 }));
      expect(result.dailyLossUsedPct).toBe(100);
      expect(result.isCompliant).toBe(false);
      const alerts = result.alerts.filter((a) => a.type === "daily_loss");
      expect(alerts).toHaveLength(1);
      expect(alerts[0].severity).toBe("critical");
      expect(alerts[0].message).toContain("BREACHED");
    });

    it("over 100% daily loss is capped at 100", () => {
      const result = calculateCompliance(makeParams({ todayPnl: -7000 }));
      expect(result.dailyLossUsedPct).toBe(100);
      expect(result.isCompliant).toBe(false);
    });
  });

  // ── Total Loss ──────────────────────────────────────────────

  describe("total loss", () => {
    it("0% used when balance equals initial", () => {
      const result = calculateCompliance(makeParams());
      expect(result.totalLossUsedPct).toBe(0);
    });

    it("balance above initial — 0% total loss used", () => {
      const result = calculateCompliance(
        makeParams({ currentBalance: 105_000 })
      );
      expect(result.totalLossUsedPct).toBe(0);
    });

    it("39% total loss used — no alerts", () => {
      // 10% of 100k = $10k max. 39% of $10k = $3900. Balance = 96100
      const result = calculateCompliance(
        makeParams({ currentBalance: 96_100 })
      );
      expect(result.totalLossUsedPct).toBeCloseTo(39, 0);
      expect(result.alerts.filter((a) => a.type === "total_loss")).toHaveLength(0);
    });

    it("40% total loss used — warning", () => {
      // 40% of $10k = $4000. Balance = 96000
      const result = calculateCompliance(
        makeParams({ currentBalance: 96_000 })
      );
      expect(result.totalLossUsedPct).toBe(40);
      const alerts = result.alerts.filter((a) => a.type === "total_loss");
      expect(alerts).toHaveLength(1);
      expect(alerts[0].severity).toBe("warning");
    });

    it("70% total loss used — critical", () => {
      // 70% of $10k = $7000. Balance = 93000
      const result = calculateCompliance(
        makeParams({ currentBalance: 93_000 })
      );
      expect(result.totalLossUsedPct).toBe(70);
      const alerts = result.alerts.filter((a) => a.type === "total_loss");
      expect(alerts).toHaveLength(1);
      expect(alerts[0].severity).toBe("critical");
    });

    it("100% total loss — breach", () => {
      // 100% of $10k = $10k. Balance = 90000
      const result = calculateCompliance(
        makeParams({ currentBalance: 90_000 })
      );
      expect(result.totalLossUsedPct).toBe(100);
      expect(result.isCompliant).toBe(false);
      const alerts = result.alerts.filter((a) => a.type === "total_loss");
      expect(alerts).toHaveLength(1);
      expect(alerts[0].message).toContain("BREACHED");
    });
  });

  // ── Profit Target ───────────────────────────────────────────

  describe("profit target", () => {
    it("0% reached when balance equals initial", () => {
      const result = calculateCompliance(makeParams());
      expect(result.profitTargetReachedPct).toBe(0);
    });

    it("50% reached", () => {
      // Target = 10% of 100k = $10k. 50% = $5k profit. Balance = 105k
      const result = calculateCompliance(
        makeParams({ currentBalance: 105_000 })
      );
      expect(result.profitTargetReachedPct).toBe(50);
    });

    it("100%+ reached — info alert", () => {
      const result = calculateCompliance(
        makeParams({ currentBalance: 110_000 })
      );
      expect(result.profitTargetReachedPct).toBe(100);
      const alerts = result.alerts.filter((a) => a.type === "profit_target");
      expect(alerts).toHaveLength(1);
      expect(alerts[0].severity).toBe("info");
      expect(alerts[0].message).toContain("reached");
    });

    it("over 100% is capped at 100", () => {
      const result = calculateCompliance(
        makeParams({ currentBalance: 115_000 })
      );
      expect(result.profitTargetReachedPct).toBe(100);
    });
  });

  // ── Time Limit ──────────────────────────────────────────────

  describe("time limit", () => {
    it("no time limit — daysRemaining is null", () => {
      const result = calculateCompliance(makeParams());
      expect(result.daysRemaining).toBeNull();
      expect(result.alerts.filter((a) => a.type === "time_limit")).toHaveLength(0);
    });

    it(">5 days remaining — no alert", () => {
      const start = new Date();
      const end = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000); // 10 days from now
      const result = calculateCompliance(
        makeParams({
          challengeStartDate: start,
          challengeEndDate: end,
        })
      );
      expect(result.daysRemaining).toBeGreaterThan(5);
      expect(result.alerts.filter((a) => a.type === "time_limit")).toHaveLength(0);
    });

    it("<=5 days remaining — warning", () => {
      const start = new Date(Date.now() - 25 * 24 * 60 * 60 * 1000);
      const end = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000); // 3 days from now
      const result = calculateCompliance(
        makeParams({
          challengeStartDate: start,
          challengeEndDate: end,
        })
      );
      expect(result.daysRemaining).toBeLessThanOrEqual(5);
      expect(result.daysRemaining).toBeGreaterThan(0);
      const alerts = result.alerts.filter((a) => a.type === "time_limit");
      expect(alerts).toHaveLength(1);
      expect(alerts[0].severity).toBe("warning");
    });

    it("0 days remaining and target not reached — critical", () => {
      const start = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      const end = new Date(Date.now() - 1000); // just expired
      const result = calculateCompliance(
        makeParams({
          challengeStartDate: start,
          challengeEndDate: end,
          currentBalance: 100_000, // target not reached
        })
      );
      expect(result.daysRemaining).toBe(0);
      const alerts = result.alerts.filter((a) => a.type === "time_limit");
      expect(alerts).toHaveLength(1);
      expect(alerts[0].severity).toBe("critical");
    });
  });

  // ── Edge Cases ──────────────────────────────────────────────

  describe("edge cases", () => {
    it("zero initial balance — no division errors", () => {
      const result = calculateCompliance(
        makeParams({ initialBalance: 0, currentBalance: 0 })
      );
      expect(result.dailyLossUsedPct).toBe(0);
      expect(result.totalLossUsedPct).toBe(0);
      expect(result.profitTargetReachedPct).toBe(0);
      expect(result.isCompliant).toBe(true);
    });

    it("negative todayPnl counts toward daily loss", () => {
      const result = calculateCompliance(makeParams({ todayPnl: -3000 }));
      expect(result.dailyLossUsedPct).toBe(60); // 3000 / 5000 * 100
    });

    it("openPositionPnl is included in daily loss calculation", () => {
      // todayPnl = -1000, openPositionPnl = -2000, effective = -3000
      const result = calculateCompliance(
        makeParams({ todayPnl: -1000, openPositionPnl: -2000 })
      );
      expect(result.dailyLossUsedPct).toBe(60); // 3000 / 5000 * 100
    });

    it("openPositionPnl is included in total loss calculation", () => {
      // currentBalance = 96000 (loss of 4000), openPositionPnl = -2000
      // totalLossFromInitial = abs(min(96000 + (-2000) - 100000, 0)) = 6000
      // 6000 / 10000 = 60%
      const result = calculateCompliance(
        makeParams({ currentBalance: 96_000, openPositionPnl: -2000 })
      );
      expect(result.totalLossUsedPct).toBe(60);
    });

    it("isCompliant is true when under all limits", () => {
      const result = calculateCompliance(
        makeParams({ todayPnl: -1000, currentBalance: 98_000 })
      );
      expect(result.isCompliant).toBe(true);
    });

    it("isCompliant is false when daily loss breached", () => {
      const result = calculateCompliance(makeParams({ todayPnl: -5000 }));
      expect(result.isCompliant).toBe(false);
    });

    it("isCompliant is false when total loss breached", () => {
      const result = calculateCompliance(
        makeParams({ currentBalance: 90_000 })
      );
      expect(result.isCompliant).toBe(false);
    });
  });

  // ── Custom Amounts Override ─────────────────────────────────

  describe("custom amounts override percentages", () => {
    it("maxDailyLossAmount takes priority over percentage", () => {
      const customRules: PropFirmRules = {
        ...ftmoRules,
        maxDailyLossAmount: 3000, // override: $3000 instead of 5% ($5000)
      };
      // $1500 loss = 50% of $3000 custom limit
      const result = calculateCompliance(
        makeParams({ rules: customRules, todayPnl: -1500 })
      );
      expect(result.dailyLossUsedPct).toBe(50);
      const alerts = result.alerts.filter((a) => a.type === "daily_loss");
      expect(alerts).toHaveLength(1);
      expect(alerts[0].severity).toBe("warning");
    });

    it("maxTotalLossAmount takes priority over percentage", () => {
      const customRules: PropFirmRules = {
        ...ftmoRules,
        maxTotalLossAmount: 6000, // override: $6000 instead of 10% ($10000)
      };
      // Balance 96000 = $4000 loss from initial = 66.7% of $6000
      const result = calculateCompliance(
        makeParams({ rules: customRules, currentBalance: 96_000 })
      );
      expect(result.totalLossUsedPct).toBeCloseTo(66.67, 0);
    });

    it("profitTargetAmount takes priority over percentage", () => {
      const customRules: PropFirmRules = {
        ...ftmoRules,
        profitTargetAmount: 5000, // override: $5000 instead of 10% ($10000)
      };
      // Balance 105000 = $5000 profit = 100% of $5000 target
      const result = calculateCompliance(
        makeParams({ rules: customRules, currentBalance: 105_000 })
      );
      expect(result.profitTargetReachedPct).toBe(100);
    });
  });

  // ── Trading Days ────────────────────────────────────────────

  describe("trading days", () => {
    it("trading days count is passed through", () => {
      const result = calculateCompliance(makeParams({ tradingDayCount: 7 }));
      expect(result.tradingDays).toBe(7);
    });
  });
});
