import "dotenv/config";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";
import { eq } from "drizzle-orm";
import {
  calculatePips,
  detectSession,
  getDayOfWeek,
  calculateDuration,
  calculateRMultiple,
} from "../lib/utils/forex";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL environment variable is not set");
}

const client = postgres(connectionString, { max: 1 });
const db = drizzle(client, { schema });

// ── Config ───────────────────────────────────────────────────────

const SEED_CLERK_ID = process.env.SEED_CLERK_ID || "seed_clerk_placeholder";

const SYMBOLS = [
  { symbol: "EURUSD", basePrice: 1.085, decimals: 5 },
  { symbol: "GBPUSD", basePrice: 1.265, decimals: 5 },
  { symbol: "USDJPY", basePrice: 149.5, decimals: 3 },
  { symbol: "GBPJPY", basePrice: 189.2, decimals: 3 },
  { symbol: "AUDUSD", basePrice: 0.655, decimals: 5 },
  { symbol: "EURGBP", basePrice: 0.858, decimals: 5 },
  { symbol: "XAUUSD", basePrice: 2035.0, decimals: 2 },
];

const EMOTIONS = [
  "calm",
  "confident",
  "fearful",
  "fomo",
  "disciplined",
  "anxious",
  "bored",
];

const SETUPS = [
  "breakout",
  "pullback",
  "trend_follow",
  "reversal",
  "range_trade",
  "supply_demand",
  "fib_retracement",
  "order_block",
];

// ── Helpers ──────────────────────────────────────────────────────

function rand(min: number, max: number): number {
  return Math.random() * (max - min) + min;
}

function randInt(min: number, max: number): number {
  return Math.floor(rand(min, max + 1));
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function pickN<T>(arr: T[], n: number): T[] {
  const shuffled = [...arr].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, n);
}

function isWeekend(d: Date): boolean {
  const day = d.getUTCDay();
  return day === 0 || day === 6;
}

function randomDate(startMs: number, endMs: number): Date {
  let d: Date;
  do {
    d = new Date(rand(startMs, endMs));
  } while (isWeekend(d));
  // Set to a random trading hour
  d.setUTCHours(randInt(1, 20), randInt(0, 59), 0, 0);
  return d;
}

function generateTrade(
  userId: string,
  accountId: string,
  openedAt: Date,
  isWin: boolean
) {
  const symbolData = pick(SYMBOLS);
  const direction = Math.random() > 0.5 ? "long" : "short";
  const lotSize = pick([0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1.0]);

  // Generate realistic price movements
  const isJpy = symbolData.symbol.includes("JPY");
  const isXau = symbolData.symbol === "XAUUSD";
  const pipSize = isJpy ? 0.01 : isXau ? 0.1 : 0.0001;
  const spread = isXau ? rand(20, 50) : isJpy ? rand(1, 3) : rand(0.5, 2);

  const entryPrice =
    symbolData.basePrice + rand(-symbolData.basePrice * 0.01, symbolData.basePrice * 0.01);

  // Winner: 10-80 pips profit, Loser: 5-50 pips loss
  const pipMove = isWin ? rand(10, 80) : rand(5, 50);
  const priceMove = pipMove * pipSize * (isWin ? 1 : -1);

  const exitPrice =
    direction === "long"
      ? entryPrice + priceMove
      : entryPrice - priceMove;

  // SL/TP
  const slDistance = rand(15, 60) * pipSize;
  const tpDistance = rand(20, 100) * pipSize;
  const stopLoss =
    direction === "long" ? entryPrice - slDistance : entryPrice + slDistance;
  const takeProfit =
    direction === "long" ? entryPrice + tpDistance : entryPrice - tpDistance;

  // Timing
  const durationMins = randInt(5, 480);
  const closedAt = new Date(openedAt.getTime() + durationMins * 60 * 1000);

  // P&L calculation
  const pips = calculatePips(
    symbolData.symbol,
    entryPrice,
    exitPrice,
    direction as "long" | "short"
  );
  const pipValue = isXau
    ? lotSize * 10
    : isJpy
      ? lotSize * 100000 * 0.01 / 149.5
      : lotSize * 10;
  const profitLoss = pips * pipValue;
  const commission = rand(0.5, 5);
  const swap = Math.random() > 0.7 ? rand(-3, 3) : 0;

  const rMultiple = calculateRMultiple({
    entryPrice,
    exitPrice,
    stopLoss,
    direction: direction as "long" | "short",
  });

  const session = detectSession(openedAt);
  const dayOfWeek = getDayOfWeek(openedAt);

  // Psychology
  const emotionTag = pick(EMOTIONS);
  const setupTags = pickN(SETUPS, randInt(1, 3));
  const confidence = randInt(1, 5);
  const isPlanned = Math.random() > 0.3;
  const ruleFollowed = isPlanned ? Math.random() > 0.2 : Math.random() > 0.5;

  const notes = [
    "Clean breakout above resistance",
    "Pullback to 61.8 fib level",
    "London open volatility play",
    "NY session continuation trade",
    "Asian range breakout",
    "Supply zone rejection",
    "Order block mitigation entry",
    "Trend continuation after pullback",
  ];

  return {
    userId,
    accountId,
    symbol: symbolData.symbol,
    direction,
    lotSize: lotSize.toFixed(4),
    entryPrice: entryPrice.toFixed(symbolData.decimals),
    exitPrice: exitPrice.toFixed(symbolData.decimals),
    stopLoss: stopLoss.toFixed(symbolData.decimals),
    takeProfit: takeProfit.toFixed(symbolData.decimals),
    pips: pips.toFixed(2),
    profitLoss: profitLoss.toFixed(2),
    profitLossPct: ((profitLoss / 10000) * 100).toFixed(4),
    commission: commission.toFixed(2),
    swap: swap.toFixed(2),
    rMultiple: rMultiple != null ? rMultiple.toFixed(2) : null,
    openedAt,
    closedAt,
    durationMins,
    session,
    dayOfWeek,
    status: "closed" as const,
    setupTags,
    emotionTag,
    confidence,
    notesBefore: Math.random() > 0.5 ? pick(notes) : null,
    notesAfter: Math.random() > 0.5 ? pick(notes) : null,
    isPlanned,
    ruleFollowed,
    importSource: "seed",
  };
}

// ── Main ─────────────────────────────────────────────────────────

async function seed() {
  console.log("Seeding database...");

  // 1. Upsert demo user
  let user = await db.query.users.findFirst({
    where: eq(schema.users.clerkId, SEED_CLERK_ID),
  });

  if (!user) {
    const [created] = await db
      .insert(schema.users)
      .values({
        clerkId: SEED_CLERK_ID,
        email: "demo@forexedge.dev",
        name: "Demo Trader",
        timezone: "UTC",
        baseCurrency: "USD",
        plan: "pro",
        onboardingCompleted: true,
      })
      .returning();
    user = created;
    console.log("  Created demo user");
  } else {
    console.log("  Demo user already exists");
  }

  // 2. Create accounts
  const personalAccount = await createOrGetAccount(user.id, {
    name: "Personal Live",
    accountType: "personal",
    broker: "IC Markets",
    platform: "mt5",
    accountNumber: "70812345",
    initialBalance: "10000.00",
    currentBalance: "10000.00",
    currency: "USD",
    leverage: "1:100",
  });

  const ftmoAccount = await createOrGetAccount(user.id, {
    name: "FTMO Challenge #1",
    accountType: "prop_challenge",
    broker: "FTMO",
    platform: "mt5",
    accountNumber: "FTMO-200001",
    initialBalance: "100000.00",
    currentBalance: "100000.00",
    currency: "USD",
    leverage: "1:100",
    propFirm: "FTMO",
    propPhase: "challenge",
    maxDailyLossPct: "5.00",
    maxDailyLossAmount: "5000.00",
    maxTotalLossPct: "10.00",
    maxTotalLossAmount: "10000.00",
    profitTargetPct: "10.00",
    profitTargetAmount: "10000.00",
    minTradingDays: 4,
    maxTradingDays: null,
    challengeStartDate: "2025-12-01",
    allowWeekendHolding: true,
    allowNewsTrading: true,
  });

  console.log("  Accounts ready");

  // 3. Generate trades
  const startDate = new Date("2025-11-01T00:00:00Z").getTime();
  const endDate = new Date("2026-02-10T00:00:00Z").getTime();

  const allTrades: ReturnType<typeof generateTrade>[] = [];

  // Personal account: 25 trades, ~55% win rate
  for (let i = 0; i < 25; i++) {
    const isWin = Math.random() < 0.55;
    const openedAt = randomDate(startDate, endDate);
    allTrades.push(generateTrade(user.id, personalAccount.id, openedAt, isWin));
  }

  // FTMO account: 35 trades, ~55% win rate
  for (let i = 0; i < 35; i++) {
    const isWin = Math.random() < 0.55;
    const openedAt = randomDate(startDate, endDate);
    allTrades.push(generateTrade(user.id, ftmoAccount.id, openedAt, isWin));
  }

  // Sort by date
  allTrades.sort(
    (a, b) => a.openedAt.getTime() - b.openedAt.getTime()
  );

  // Delete existing seed trades, then insert
  await db
    .delete(schema.trades)
    .where(eq(schema.trades.importSource, "seed"));

  for (const trade of allTrades) {
    await db.insert(schema.trades).values(trade);
  }

  console.log(`  Inserted ${allTrades.length} trades`);

  // 4. Update account balances
  const personalPnl = allTrades
    .filter((t) => t.accountId === personalAccount.id)
    .reduce((s, t) => s + parseFloat(t.profitLoss), 0);

  const ftmoPnl = allTrades
    .filter((t) => t.accountId === ftmoAccount.id)
    .reduce((s, t) => s + parseFloat(t.profitLoss), 0);

  await db
    .update(schema.accounts)
    .set({ currentBalance: (10000 + personalPnl).toFixed(2) })
    .where(eq(schema.accounts.id, personalAccount.id));

  await db
    .update(schema.accounts)
    .set({ currentBalance: (100000 + ftmoPnl).toFixed(2) })
    .where(eq(schema.accounts.id, ftmoAccount.id));

  console.log(
    `  Updated balances: Personal=$${(10000 + personalPnl).toFixed(2)}, FTMO=$${(100000 + ftmoPnl).toFixed(2)}`
  );

  console.log("Seed complete!");
  process.exit(0);
}

async function createOrGetAccount(
  userId: string,
  data: Omit<typeof schema.accounts.$inferInsert, "userId" | "id">
) {
  const existing = await db.query.accounts.findFirst({
    where: eq(schema.accounts.name, data.name),
  });
  if (existing && existing.userId === userId) return existing;

  const [account] = await db
    .insert(schema.accounts)
    .values({ userId, ...data })
    .returning();
  return account;
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
