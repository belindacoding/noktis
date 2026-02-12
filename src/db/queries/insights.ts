import { db } from "@/db";
import { aiInsights } from "@/db/schema";
import { eq, and, desc } from "drizzle-orm";

export async function getInsightsByUserId(userId: string) {
  return db.query.aiInsights.findMany({
    where: eq(aiInsights.userId, userId),
    orderBy: [desc(aiInsights.createdAt)],
  });
}

export async function getUnreadInsights(userId: string) {
  return db.query.aiInsights.findMany({
    where: and(
      eq(aiInsights.userId, userId),
      eq(aiInsights.isRead, false),
      eq(aiInsights.isDismissed, false)
    ),
    orderBy: [desc(aiInsights.createdAt)],
  });
}
