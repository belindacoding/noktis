import { db } from "@/db";
import { trades } from "@/db/schema";
import { eq, and, desc, between } from "drizzle-orm";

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
