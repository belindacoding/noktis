import { db } from "@/db";
import { dailySnapshots } from "@/db/schema";
import { eq, and, between, desc } from "drizzle-orm";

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
