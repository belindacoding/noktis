import { describe, it, expect } from "vitest";
import {
  calculatePips,
  detectSession,
  calculateRMultiple,
  calculateDuration,
  normalizeSymbol,
  getDayOfWeek,
} from "@/lib/utils/forex";

describe("calculatePips", () => {
  it("long non-JPY: positive pips", () => {
    // EURUSD long: entry 1.1000, exit 1.1050 = +50 pips
    const pips = calculatePips("EURUSD", 1.1, 1.105, "long");
    expect(pips).toBeCloseTo(50, 1);
  });

  it("long non-JPY: negative pips", () => {
    // EURUSD long: entry 1.1050, exit 1.1000 = -50 pips
    const pips = calculatePips("EURUSD", 1.105, 1.1, "long");
    expect(pips).toBeCloseTo(-50, 1);
  });

  it("short non-JPY: positive pips", () => {
    // GBPUSD short: entry 1.3050, exit 1.3000 = +50 pips
    const pips = calculatePips("GBPUSD", 1.305, 1.3, "short");
    expect(pips).toBeCloseTo(50, 1);
  });

  it("short non-JPY: negative pips", () => {
    // GBPUSD short: entry 1.3000, exit 1.3050 = -50 pips
    const pips = calculatePips("GBPUSD", 1.3, 1.305, "short");
    expect(pips).toBeCloseTo(-50, 1);
  });

  it("long JPY pair: positive pips", () => {
    // USDJPY long: entry 145.00, exit 145.50 = +50 pips
    const pips = calculatePips("USDJPY", 145.0, 145.5, "long");
    expect(pips).toBeCloseTo(50, 1);
  });

  it("short JPY pair: positive pips", () => {
    // GBPJPY short: entry 185.50, exit 185.00 = +50 pips
    const pips = calculatePips("GBPJPY", 185.5, 185.0, "short");
    expect(pips).toBeCloseTo(50, 1);
  });

  it("JPY pair: negative pips on wrong direction", () => {
    // EURJPY long: entry 160.50, exit 160.00 = -50 pips
    const pips = calculatePips("EURJPY", 160.5, 160.0, "long");
    expect(pips).toBeCloseTo(-50, 1);
  });

  it("case insensitive symbol", () => {
    const pips = calculatePips("usdjpy", 145.0, 145.5, "long");
    expect(pips).toBeCloseTo(50, 1);
  });
});

describe("detectSession", () => {
  it("asian session (03:00 UTC Monday)", () => {
    const date = new Date("2025-01-06T03:00:00Z"); // Monday
    expect(detectSession(date)).toBe("asian");
  });

  it("london_open session (07:30 UTC Tuesday)", () => {
    const date = new Date("2025-01-07T07:30:00Z"); // Tuesday
    expect(detectSession(date)).toBe("london_open");
  });

  it("london session (10:00 UTC Wednesday)", () => {
    const date = new Date("2025-01-08T10:00:00Z"); // Wednesday
    expect(detectSession(date)).toBe("london");
  });

  it("overlap session (14:00 UTC Thursday)", () => {
    const date = new Date("2025-01-09T14:00:00Z"); // Thursday
    expect(detectSession(date)).toBe("overlap");
  });

  it("new_york session (18:00 UTC Monday)", () => {
    const date = new Date("2025-01-06T18:00:00Z"); // Monday
    expect(detectSession(date)).toBe("new_york");
  });

  it("off_hours on Saturday", () => {
    const date = new Date("2025-01-04T12:00:00Z"); // Saturday
    expect(detectSession(date)).toBe("off_hours");
  });

  it("off_hours on Sunday before market open", () => {
    const date = new Date("2025-01-05T15:00:00Z"); // Sunday 15:00 UTC
    expect(detectSession(date)).toBe("off_hours");
  });

  it("off_hours Friday after market close", () => {
    const date = new Date("2025-01-10T22:00:00Z"); // Friday 22:00 UTC
    expect(detectSession(date)).toBe("off_hours");
  });
});

describe("calculateRMultiple", () => {
  it("positive R-multiple on winning long trade", () => {
    const r = calculateRMultiple({
      entryPrice: 1.1,
      exitPrice: 1.12,
      stopLoss: 1.09,
      direction: "long",
    });
    // risk = 1.10 - 1.09 = 0.01, reward = 1.12 - 1.10 = 0.02, R = 2.0
    expect(r).toBe(2);
  });

  it("negative R-multiple on losing long trade", () => {
    const r = calculateRMultiple({
      entryPrice: 1.1,
      exitPrice: 1.095,
      stopLoss: 1.09,
      direction: "long",
    });
    // risk = 0.01, reward = -0.005, R = -0.5
    expect(r).toBe(-0.5);
  });

  it("positive R on winning short trade", () => {
    const r = calculateRMultiple({
      entryPrice: 1.3,
      exitPrice: 1.28,
      stopLoss: 1.31,
      direction: "short",
    });
    // risk = 1.31 - 1.30 = 0.01, reward = 1.30 - 1.28 = 0.02, R = 2.0
    expect(r).toBe(2);
  });

  it("returns null when stopLoss is 0 (falsy)", () => {
    const r = calculateRMultiple({
      entryPrice: 1.1,
      exitPrice: 1.12,
      stopLoss: 0,
      direction: "long",
    });
    expect(r).toBeNull();
  });

  it("returns null when risk is zero (stopLoss equals entry for long)", () => {
    const r = calculateRMultiple({
      entryPrice: 1.1,
      exitPrice: 1.12,
      stopLoss: 1.1,
      direction: "long",
    });
    expect(r).toBeNull();
  });

  it("returns null when risk is negative (stopLoss above entry for long)", () => {
    const r = calculateRMultiple({
      entryPrice: 1.1,
      exitPrice: 1.12,
      stopLoss: 1.15,
      direction: "long",
    });
    expect(r).toBeNull();
  });
});

describe("calculateDuration", () => {
  it("basic duration in minutes", () => {
    const open = new Date("2025-01-06T10:00:00Z");
    const close = new Date("2025-01-06T12:30:00Z");
    expect(calculateDuration(open, close)).toBe(150);
  });

  it("zero duration when same time", () => {
    const t = new Date("2025-01-06T10:00:00Z");
    expect(calculateDuration(t, t)).toBe(0);
  });

  it("cross-day duration", () => {
    const open = new Date("2025-01-06T23:00:00Z");
    const close = new Date("2025-01-07T01:00:00Z");
    expect(calculateDuration(open, close)).toBe(120);
  });
});

describe("normalizeSymbol", () => {
  it("removes slashes: EUR/USD → EURUSD", () => {
    expect(normalizeSymbol("EUR/USD")).toBe("EURUSD");
  });

  it("removes underscores: eur_usd → EURUSD", () => {
    expect(normalizeSymbol("eur_usd")).toBe("EURUSD");
  });

  it("removes dashes: gbp-jpy → GBPJPY", () => {
    expect(normalizeSymbol("gbp-jpy")).toBe("GBPJPY");
  });

  it("removes dots: usd.chf → USDCHF", () => {
    expect(normalizeSymbol("usd.chf")).toBe("USDCHF");
  });

  it("uppercases: eurusd → EURUSD", () => {
    expect(normalizeSymbol("eurusd")).toBe("EURUSD");
  });

  it("already normalized passes through", () => {
    expect(normalizeSymbol("EURUSD")).toBe("EURUSD");
  });

  it("removes spaces: EUR USD → EURUSD", () => {
    expect(normalizeSymbol("EUR USD")).toBe("EURUSD");
  });
});

describe("getDayOfWeek", () => {
  it("returns monday for a Monday UTC date", () => {
    expect(getDayOfWeek(new Date("2025-01-06T12:00:00Z"))).toBe("monday");
  });

  it("returns friday for a Friday UTC date", () => {
    expect(getDayOfWeek(new Date("2025-01-10T12:00:00Z"))).toBe("friday");
  });

  it("returns sunday for a Sunday UTC date", () => {
    expect(getDayOfWeek(new Date("2025-01-05T12:00:00Z"))).toBe("sunday");
  });

  it("returns wednesday for a Wednesday UTC date", () => {
    expect(getDayOfWeek(new Date("2025-01-08T12:00:00Z"))).toBe("wednesday");
  });
});
