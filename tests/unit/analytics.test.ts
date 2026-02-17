import { describe, it, expect } from "vitest";
import { type InferSelectModel } from "drizzle-orm";
import type { trades } from "@/db/schema";
import {
  toNum,
  calculateTradeStats,
  calculateEquityCurve,
  calculateSessionStats,
  calculatePairStats,
  calculateDayOfWeekStats,
  calculateCalendarData,
} from "@/lib/utils/analytics";

type Trade = InferSelectModel<typeof trades>;

// ── Test helper ──────────────────────────────────────────────────

/** Build a minimal mock Trade with sensible defaults. Override per test. */
function makeTrade(overrides: Partial<Trade> = {}): Trade {
  return {
    id: crypto.randomUUID(),
    userId: "user-1",
    accountId: "acct-1",
    symbol: "EURUSD",
    direction: "long",
    lotSize: "0.10",
    entryPrice: "1.100000",
    exitPrice: "1.101000",
    stopLoss: null,
    takeProfit: null,
    pips: "10.00",
    profitLoss: "100.00",
    profitLossPct: "1.0000",
    commission: "0",
    swap: "0",
    rMultiple: null,
    openedAt: new Date("2025-06-02T10:00:00Z"), // Monday, London session
    closedAt: new Date("2025-06-02T12:00:00Z"),
    durationMins: 120,
    session: "london",
    dayOfWeek: "monday",
    status: "closed",
    setupTags: null,
    emotionTag: null,
    confidence: null,
    notesBefore: null,
    notesAfter: null,
    screenshots: null,
    isPlanned: false,
    ruleFollowed: null,
    externalId: null,
    importSource: null,
    importBatchId: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

// ── toNum ────────────────────────────────────────────────────────

describe("toNum", () => {
  it("parses a numeric string", () => {
    expect(toNum("123.45")).toBe(123.45);
  });

  it("returns a number as-is", () => {
    expect(toNum(42)).toBe(42);
  });

  it("returns 0 for null", () => {
    expect(toNum(null)).toBe(0);
  });

  it("returns 0 for undefined", () => {
    expect(toNum(undefined)).toBe(0);
  });

  it("returns 0 for NaN string", () => {
    expect(toNum("not-a-number")).toBe(0);
  });
});

// ── calculateTradeStats ──────────────────────────────────────────

describe("calculateTradeStats", () => {
  it("returns zeroed stats for empty array", () => {
    const stats = calculateTradeStats([]);
    expect(stats.totalTrades).toBe(0);
    expect(stats.wins).toBe(0);
    expect(stats.losses).toBe(0);
    expect(stats.winRate).toBe(0);
    expect(stats.totalPnl).toBe(0);
    expect(stats.profitFactor).toBe(0);
    expect(stats.netPnl).toBe(0);
  });

  it("calculates stats for a single winning trade", () => {
    const stats = calculateTradeStats([makeTrade({ profitLoss: "150.00" })]);
    expect(stats.totalTrades).toBe(1);
    expect(stats.wins).toBe(1);
    expect(stats.losses).toBe(0);
    expect(stats.winRate).toBe(100);
    expect(stats.totalPnl).toBe(150);
    expect(stats.bestTrade).toBe(150);
    expect(stats.worstTrade).toBe(150);
    expect(stats.longestWinStreak).toBe(1);
    expect(stats.longestLoseStreak).toBe(0);
  });

  it("calculates stats for a single losing trade", () => {
    const stats = calculateTradeStats([makeTrade({ profitLoss: "-80.00" })]);
    expect(stats.totalTrades).toBe(1);
    expect(stats.wins).toBe(0);
    expect(stats.losses).toBe(1);
    expect(stats.winRate).toBe(0);
    expect(stats.totalPnl).toBe(-80);
    expect(stats.bestTrade).toBe(-80);
    expect(stats.worstTrade).toBe(-80);
  });

  it("handles mixed wins and losses", () => {
    const trades = [
      makeTrade({ profitLoss: "200.00", pips: "20.00" }),
      makeTrade({ profitLoss: "-50.00", pips: "-5.00" }),
      makeTrade({ profitLoss: "100.00", pips: "10.00" }),
    ];
    const stats = calculateTradeStats(trades);
    expect(stats.totalTrades).toBe(3);
    expect(stats.wins).toBe(2);
    expect(stats.losses).toBe(1);
    expect(stats.winRate).toBeCloseTo(66.67, 1);
    expect(stats.totalPnl).toBe(250);
    expect(stats.totalPips).toBe(25);
    expect(stats.bestTrade).toBe(200);
    expect(stats.worstTrade).toBe(-50);
  });

  it("tracks longest win and lose streaks", () => {
    const trades = [
      makeTrade({ profitLoss: "10.00" }),  // W
      makeTrade({ profitLoss: "20.00" }),  // W
      makeTrade({ profitLoss: "30.00" }),  // W
      makeTrade({ profitLoss: "-10.00" }), // L
      makeTrade({ profitLoss: "-20.00" }), // L
      makeTrade({ profitLoss: "5.00" }),   // W
    ];
    const stats = calculateTradeStats(trades);
    expect(stats.longestWinStreak).toBe(3);
    expect(stats.longestLoseStreak).toBe(2);
  });

  it("calculates profit factor correctly", () => {
    // grossProfit = 300, grossLoss = 100, profitFactor = 3.0
    const trades = [
      makeTrade({ profitLoss: "200.00" }),
      makeTrade({ profitLoss: "100.00" }),
      makeTrade({ profitLoss: "-100.00" }),
    ];
    const stats = calculateTradeStats(trades);
    expect(stats.profitFactor).toBe(3);
  });

  it("profitFactor is 0 when all trades are losses (no gross profit)", () => {
    const trades = [
      makeTrade({ profitLoss: "-50.00" }),
      makeTrade({ profitLoss: "-30.00" }),
    ];
    const stats = calculateTradeStats(trades);
    expect(stats.profitFactor).toBe(0);
  });

  it("includes commission and swap in netPnl", () => {
    const trades = [
      makeTrade({ profitLoss: "100.00", commission: "7.50", swap: "2.50" }),
    ];
    const stats = calculateTradeStats(trades);
    expect(stats.totalPnl).toBe(100);
    expect(stats.netPnl).toBe(90); // 100 - 7.50 - 2.50
  });

  it("filters out open trades", () => {
    const trades = [
      makeTrade({ status: "open", profitLoss: "500.00" }),
      makeTrade({ status: "closed", profitLoss: "100.00" }),
    ];
    const stats = calculateTradeStats(trades);
    expect(stats.totalTrades).toBe(1);
    expect(stats.totalPnl).toBe(100);
  });
});

// ── calculateEquityCurve ─────────────────────────────────────────

describe("calculateEquityCurve", () => {
  it("returns empty array for no trades", () => {
    expect(calculateEquityCurve([], 10000)).toEqual([]);
  });

  it("returns single point for one trade", () => {
    const trades = [
      makeTrade({
        profitLoss: "50.00",
        closedAt: new Date("2025-06-02T14:00:00Z"),
      }),
    ];
    const curve = calculateEquityCurve(trades, 10000);
    expect(curve).toHaveLength(1);
    expect(curve[0].date).toBe("2025-06-02");
    expect(curve[0].balance).toBe(10050);
    expect(curve[0].dailyPnl).toBe(50);
  });

  it("accumulates balance across multiple days", () => {
    const trades = [
      makeTrade({
        profitLoss: "100.00",
        closedAt: new Date("2025-06-02T14:00:00Z"),
      }),
      makeTrade({
        profitLoss: "-30.00",
        closedAt: new Date("2025-06-03T10:00:00Z"),
      }),
    ];
    const curve = calculateEquityCurve(trades, 10000);
    expect(curve).toHaveLength(2);
    expect(curve[0]).toEqual({ date: "2025-06-02", balance: 10100, dailyPnl: 100 });
    expect(curve[1]).toEqual({ date: "2025-06-03", balance: 10070, dailyPnl: -30 });
  });

  it("aggregates multiple trades on the same day", () => {
    const trades = [
      makeTrade({
        profitLoss: "60.00",
        closedAt: new Date("2025-06-02T09:00:00Z"),
      }),
      makeTrade({
        profitLoss: "-20.00",
        closedAt: new Date("2025-06-02T15:00:00Z"),
      }),
    ];
    const curve = calculateEquityCurve(trades, 5000);
    expect(curve).toHaveLength(1);
    expect(curve[0].dailyPnl).toBe(40);
    expect(curve[0].balance).toBe(5040);
  });
});

// ── calculateSessionStats ────────────────────────────────────────

describe("calculateSessionStats", () => {
  it("returns empty array for no trades", () => {
    expect(calculateSessionStats([])).toEqual([]);
  });

  it("calculates stats for a single session", () => {
    const trades = [
      makeTrade({ session: "london", profitLoss: "100.00", pips: "10.00", durationMins: 60 }),
      makeTrade({ session: "london", profitLoss: "-40.00", pips: "-4.00", durationMins: 30 }),
    ];
    const stats = calculateSessionStats(trades);
    expect(stats).toHaveLength(1);
    expect(stats[0].session).toBe("london");
    expect(stats[0].tradeCount).toBe(2);
    expect(stats[0].winRate).toBe(50);
    expect(stats[0].totalPnl).toBe(60);
    expect(stats[0].totalPips).toBe(6);
    expect(stats[0].avgDuration).toBe(45);
  });

  it("returns sessions in canonical order", () => {
    const trades = [
      makeTrade({ session: "new_york", profitLoss: "50.00" }),
      makeTrade({ session: "asian", profitLoss: "30.00" }),
      makeTrade({ session: "london", profitLoss: "20.00" }),
    ];
    const stats = calculateSessionStats(trades);
    expect(stats.map((s) => s.session)).toEqual(["asian", "london", "new_york"]);
  });
});

// ── calculatePairStats ───────────────────────────────────────────

describe("calculatePairStats", () => {
  it("returns empty array for no trades", () => {
    expect(calculatePairStats([])).toEqual([]);
  });

  it("calculates stats for a single pair", () => {
    const trades = [
      makeTrade({ symbol: "EURUSD", profitLoss: "100.00", pips: "10.00" }),
      makeTrade({ symbol: "EURUSD", profitLoss: "-30.00", pips: "-3.00" }),
    ];
    const stats = calculatePairStats(trades);
    expect(stats).toHaveLength(1);
    expect(stats[0].symbol).toBe("EURUSD");
    expect(stats[0].category).toBe("major");
    expect(stats[0].tradeCount).toBe(2);
    expect(stats[0].winRate).toBe(50);
    expect(stats[0].totalPnl).toBe(70);
    expect(stats[0].totalPips).toBe(7);
  });

  it("sorts pairs by trade count descending", () => {
    const trades = [
      makeTrade({ symbol: "GBPJPY", profitLoss: "10.00" }),
      makeTrade({ symbol: "EURUSD", profitLoss: "10.00" }),
      makeTrade({ symbol: "EURUSD", profitLoss: "20.00" }),
      makeTrade({ symbol: "EURUSD", profitLoss: "30.00" }),
      makeTrade({ symbol: "GBPJPY", profitLoss: "15.00" }),
    ];
    const stats = calculatePairStats(trades);
    expect(stats).toHaveLength(2);
    expect(stats[0].symbol).toBe("EURUSD");
    expect(stats[0].tradeCount).toBe(3);
    expect(stats[1].symbol).toBe("GBPJPY");
    expect(stats[1].tradeCount).toBe(2);
  });
});

// ── calculateDayOfWeekStats ──────────────────────────────────────

describe("calculateDayOfWeekStats", () => {
  it("returns all 5 weekdays with zeros for no trades", () => {
    const stats = calculateDayOfWeekStats([]);
    expect(stats).toHaveLength(5);
    expect(stats.map((s) => s.day)).toEqual([
      "monday", "tuesday", "wednesday", "thursday", "friday",
    ]);
    stats.forEach((s) => {
      expect(s.tradeCount).toBe(0);
      expect(s.winRate).toBe(0);
      expect(s.totalPnl).toBe(0);
    });
  });

  it("calculates stats for a single day", () => {
    const trades = [
      makeTrade({ dayOfWeek: "wednesday", profitLoss: "80.00", pips: "8.00" }),
      makeTrade({ dayOfWeek: "wednesday", profitLoss: "-20.00", pips: "-2.00" }),
    ];
    const stats = calculateDayOfWeekStats(trades);
    const wed = stats.find((s) => s.day === "wednesday")!;
    expect(wed.tradeCount).toBe(2);
    expect(wed.winRate).toBe(50);
    expect(wed.totalPnl).toBe(60);
    expect(wed.totalPips).toBe(6);
  });

  it("includes zero-trade days alongside populated days", () => {
    const trades = [
      makeTrade({ dayOfWeek: "monday", profitLoss: "50.00" }),
      makeTrade({ dayOfWeek: "friday", profitLoss: "30.00" }),
    ];
    const stats = calculateDayOfWeekStats(trades);
    expect(stats).toHaveLength(5);
    expect(stats.find((s) => s.day === "monday")!.tradeCount).toBe(1);
    expect(stats.find((s) => s.day === "tuesday")!.tradeCount).toBe(0);
    expect(stats.find((s) => s.day === "wednesday")!.tradeCount).toBe(0);
    expect(stats.find((s) => s.day === "thursday")!.tradeCount).toBe(0);
    expect(stats.find((s) => s.day === "friday")!.tradeCount).toBe(1);
  });
});

// ── calculateCalendarData ────────────────────────────────────────

describe("calculateCalendarData", () => {
  it("returns empty array for no trades", () => {
    expect(calculateCalendarData([])).toEqual([]);
  });

  it("creates a single calendar day entry", () => {
    const trades = [
      makeTrade({
        profitLoss: "120.00",
        closedAt: new Date("2025-06-04T14:00:00Z"),
      }),
    ];
    const data = calculateCalendarData(trades);
    expect(data).toHaveLength(1);
    expect(data[0].date).toBe("2025-06-04");
    expect(data[0].pnl).toBe(120);
    expect(data[0].tradeCount).toBe(1);
    expect(data[0].wins).toBe(1);
    expect(data[0].losses).toBe(0);
  });

  it("aggregates multiple days and sorts by date", () => {
    const trades = [
      makeTrade({
        profitLoss: "-25.00",
        closedAt: new Date("2025-06-05T09:00:00Z"),
      }),
      makeTrade({
        profitLoss: "75.00",
        closedAt: new Date("2025-06-03T15:00:00Z"),
      }),
      makeTrade({
        profitLoss: "50.00",
        closedAt: new Date("2025-06-05T16:00:00Z"),
      }),
    ];
    const data = calculateCalendarData(trades);
    expect(data).toHaveLength(2);
    // Sorted by date ascending
    expect(data[0].date).toBe("2025-06-03");
    expect(data[0].pnl).toBe(75);
    expect(data[0].tradeCount).toBe(1);
    expect(data[0].wins).toBe(1);
    expect(data[0].losses).toBe(0);

    expect(data[1].date).toBe("2025-06-05");
    expect(data[1].pnl).toBe(25); // -25 + 50
    expect(data[1].tradeCount).toBe(2);
    expect(data[1].wins).toBe(1);
    expect(data[1].losses).toBe(1);
  });
});
