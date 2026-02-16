import { db } from "@/db";
import { dailySnapshots } from "@/db/schema";
import { eq, and, between, desc } from "drizzle-orm";
import type { InferInsertModel } from "drizzle-orm";

export async function getDailySnapshots(
  accountId: string,
  startDate: string,
  endDate: string
) {
  return db.query.dailySnapshots.findMany({
    where: and(
      eq(dailySnapshots.accountId, accountId),
      between(dailySnapshots.date, startDate, endDate)
    ),
    orderBy: [desc(dailySnapshots.date)],
  });
}

export async function getLatestSnapshot(accountId: string) {
  return db.query.dailySnapshots.findFirst({
    where: eq(dailySnapshots.accountId, accountId),
    orderBy: [desc(dailySnapshots.date)],
  });
}

type DailySnapshotInsert = InferInsertModel<typeof dailySnapshots>;

export async function upsertDailySnapshot(data: DailySnapshotInsert) {
  const [snapshot] = await db
    .insert(dailySnapshots)
    .values(data)
    .onConflictDoUpdate({
      target: [dailySnapshots.accountId, dailySnapshots.date],
      set: {
        startingBalance: data.startingBalance,
        endingBalance: data.endingBalance,
        highWaterMark: data.highWaterMark,
        dailyPnl: data.dailyPnl,
        dailyPnlPct: data.dailyPnlPct,
        tradeCount: data.tradeCount,
        winCount: data.winCount,
        lossCount: data.lossCount,
        totalPips: data.totalPips,
        totalLots: data.totalLots,
        maxDrawdown: data.maxDrawdown,
        maxDrawdownPct: data.maxDrawdownPct,
        dailyLossUsedPct: data.dailyLossUsedPct,
        totalLossUsedPct: data.totalLossUsedPct,
        profitTargetReachedPct: data.profitTargetReachedPct,
        isCompliant: data.isCompliant,
        complianceNotes: data.complianceNotes,
      },
    })
    .returning();
  return snapshot;
}
