import { db } from "@/db";
import { aiInsights } from "@/db/schema";
import { eq, and, desc, sql } from "drizzle-orm";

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

// ── Compliance Alert Functions ────────────────────────────────────

interface CreateAlertParams {
  alertType: string;
  severity: "info" | "warning" | "critical";
  message: string;
  metrics?: Record<string, unknown>;
}

/**
 * Insert a compliance alert into aiInsights with dedup:
 * only one alert per accountId + alertType + today (UTC).
 */
export async function createComplianceAlert(
  userId: string,
  accountId: string,
  alert: CreateAlertParams
) {
  const todayStr = new Date().toISOString().slice(0, 10);

  // Dedup check: same account + alert type + today
  const existing = await db.query.aiInsights.findFirst({
    where: and(
      eq(aiInsights.userId, userId),
      eq(aiInsights.accountId, accountId),
      eq(aiInsights.type, "alert"),
      eq(aiInsights.category, "compliance"),
      sql`(${aiInsights.metadata}->>'alertType') = ${alert.alertType}`,
      sql`(${aiInsights.metadata}->>'date') = ${todayStr}`
    ),
  });

  if (existing) return existing;

  const [inserted] = await db
    .insert(aiInsights)
    .values({
      userId,
      accountId,
      type: "alert",
      category: "compliance",
      title: `Compliance Alert: ${alert.alertType.replace(/_/g, " ")}`,
      content: alert.message,
      severity: alert.severity,
      metadata: {
        alertType: alert.alertType,
        date: todayStr,
        ...alert.metrics,
      },
    })
    .returning();

  return inserted;
}

/**
 * Get active (unread, undismissed) compliance alerts for a user,
 * ordered by severity (critical first) then most recent.
 */
export async function getActiveAlerts(userId: string, limit = 10) {
  return db.query.aiInsights.findMany({
    where: and(
      eq(aiInsights.userId, userId),
      eq(aiInsights.type, "alert"),
      eq(aiInsights.category, "compliance"),
      eq(aiInsights.isRead, false),
      eq(aiInsights.isDismissed, false)
    ),
    orderBy: [
      sql`CASE ${aiInsights.severity} WHEN 'critical' THEN 0 WHEN 'warning' THEN 1 ELSE 2 END`,
      desc(aiInsights.createdAt),
    ],
    limit,
    with: { account: true },
  });
}

export async function dismissAlert(alertId: string, userId: string) {
  const [updated] = await db
    .update(aiInsights)
    .set({ isDismissed: true })
    .where(and(eq(aiInsights.id, alertId), eq(aiInsights.userId, userId)))
    .returning();
  return updated;
}

export async function markAlertRead(alertId: string, userId: string) {
  const [updated] = await db
    .update(aiInsights)
    .set({ isRead: true })
    .where(and(eq(aiInsights.id, alertId), eq(aiInsights.userId, userId)))
    .returning();
  return updated;
}

export async function getAlertCountByUserId(userId: string) {
  const [result] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(aiInsights)
    .where(
      and(
        eq(aiInsights.userId, userId),
        eq(aiInsights.type, "alert"),
        eq(aiInsights.category, "compliance"),
        eq(aiInsights.isRead, false),
        eq(aiInsights.isDismissed, false)
      )
    );
  return result?.count ?? 0;
}
