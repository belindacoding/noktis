import { db } from "@/db";
import { trades } from "@/db/schema";
import { eq, and, desc, asc, between, gte, sql, type SQL } from "drizzle-orm";
import type { InferInsertModel } from "drizzle-orm";

export async function getTradesByUserId(userId: string) {
  return db.query.trades.findMany({
    where: eq(trades.userId, userId),
    orderBy: [desc(trades.openedAt)],
  });
}

export async function getTradeById(tradeId: string) {
  return db.query.trades.findFirst({
    where: eq(trades.id, tradeId),
  });
}

export async function getTradesByAccountId(accountId: string) {
  return db.query.trades.findMany({
    where: eq(trades.accountId, accountId),
    orderBy: [desc(trades.openedAt)],
  });
}

export async function getTradesByDateRange(
  userId: string,
  startDate: Date,
  endDate: Date
) {
  return db.query.trades.findMany({
    where: and(
      eq(trades.userId, userId),
      between(trades.openedAt, startDate, endDate)
    ),
    orderBy: [desc(trades.openedAt)],
  });
}

export async function getClosedTradesByUserId(userId: string) {
  return db.query.trades.findMany({
    where: and(
      eq(trades.userId, userId),
      eq(trades.status, "closed")
    ),
    orderBy: [desc(trades.openedAt)],
  });
}

export async function getClosedTradesByAccountId(accountId: string) {
  return db.query.trades.findMany({
    where: and(
      eq(trades.accountId, accountId),
      eq(trades.status, "closed")
    ),
    orderBy: [desc(trades.openedAt)],
  });
}

// ── Open / Recent / Top Pairs ────────────────────────────────────

export async function getOpenTradesByUserId(userId: string) {
  return db.query.trades.findMany({
    where: and(eq(trades.userId, userId), eq(trades.status, "open")),
    orderBy: [desc(trades.openedAt)],
  });
}

export async function getRecentlyTradedSymbols(
  userId: string,
  daysBehind = 7
): Promise<string[]> {
  const cutoff = new Date(Date.now() - daysBehind * 24 * 60 * 60 * 1000);
  const rows = await db
    .selectDistinct({ symbol: trades.symbol })
    .from(trades)
    .where(and(eq(trades.userId, userId), gte(trades.openedAt, cutoff)));
  return rows.map((r) => r.symbol);
}

export async function getTopTradedPairs(
  userId: string,
  limit = 5
): Promise<string[]> {
  const cutoff = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
  const rows = await db
    .select({
      symbol: trades.symbol,
      count: sql<number>`count(*)::int`,
    })
    .from(trades)
    .where(and(eq(trades.userId, userId), gte(trades.openedAt, cutoff)))
    .groupBy(trades.symbol)
    .orderBy(desc(sql`count(*)`))
    .limit(limit);
  return rows.map((r) => r.symbol);
}

// ── Filtered trades with pagination ───────────────────────────────

interface TradeFilters {
  accountId?: string;
  symbol?: string;
  session?: string;
  direction?: string;
  status?: string;
  sortBy?: string;
  sortDir?: "asc" | "desc";
  page?: number;
  pageSize?: number;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const SORT_COLUMN_MAP: Record<string, any> = {
  openedAt: trades.openedAt,
  closedAt: trades.closedAt,
  profitLoss: trades.profitLoss,
  pips: trades.pips,
  symbol: trades.symbol,
  lotSize: trades.lotSize,
};

export async function getFilteredTrades(userId: string, filters: TradeFilters) {
  const {
    accountId,
    symbol,
    session,
    direction,
    status,
    sortBy = "openedAt",
    sortDir = "desc",
    page = 1,
    pageSize = 20,
  } = filters;

  const conditions: SQL[] = [eq(trades.userId, userId)];

  if (accountId) conditions.push(eq(trades.accountId, accountId));
  if (symbol) conditions.push(eq(trades.symbol, symbol));
  if (session) conditions.push(eq(trades.session, session));
  if (direction) conditions.push(eq(trades.direction, direction));
  if (status) conditions.push(eq(trades.status, status));

  const whereClause = and(...conditions)!;

  const sortColumn = SORT_COLUMN_MAP[sortBy] || trades.openedAt;
  const orderFn = sortDir === "asc" ? asc : desc;

  const offset = (page - 1) * pageSize;

  const [tradeRows, countResult] = await Promise.all([
    db
      .select()
      .from(trades)
      .where(whereClause)
      .orderBy(orderFn(sortColumn))
      .limit(pageSize)
      .offset(offset),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(trades)
      .where(whereClause),
  ]);

  const total = countResult[0]?.count ?? 0;

  return { trades: tradeRows, total };
}

// ── CRUD ──────────────────────────────────────────────────────────

type TradeInsert = InferInsertModel<typeof trades>;

export async function createTrade(data: TradeInsert) {
  const [trade] = await db.insert(trades).values(data).returning();
  return trade;
}

export async function updateTrade(
  tradeId: string,
  userId: string,
  data: Partial<TradeInsert>
) {
  const [updated] = await db
    .update(trades)
    .set({ ...data, updatedAt: new Date() })
    .where(and(eq(trades.id, tradeId), eq(trades.userId, userId)))
    .returning();
  return updated;
}

export async function deleteTrade(tradeId: string, userId: string) {
  const [deleted] = await db
    .delete(trades)
    .where(and(eq(trades.id, tradeId), eq(trades.userId, userId)))
    .returning({ id: trades.id });
  return deleted;
}
