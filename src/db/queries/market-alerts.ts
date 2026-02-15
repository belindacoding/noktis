import { db } from "@/db";
import { aiInsights } from "@/db/schema";
import { eq, and, sql } from "drizzle-orm";

interface CreateMarketAlertParams {
  userId: string;
  eventTitle: string;
  eventDate: string; // ISO date string for dedup
  severity: "info" | "warning" | "critical";
  title: string;
  content: string;
  metadata?: Record<string, unknown>;
}

/**
 * Insert a market event alert into aiInsights with dedup:
 * only one alert per userId + eventTitle + eventDate.
 * Same pattern as createComplianceAlert in insights.ts.
 */
export async function createMarketEventAlert(params: CreateMarketAlertParams) {
  const { userId, eventTitle, eventDate, severity, title, content, metadata } =
    params;

  // Dedup check: same user + event title + event date
  const existing = await db.query.aiInsights.findFirst({
    where: and(
      eq(aiInsights.userId, userId),
      eq(aiInsights.type, "alert"),
      eq(aiInsights.category, "market"),
      sql`(${aiInsights.metadata}->>'eventTitle') = ${eventTitle}`,
      sql`(${aiInsights.metadata}->>'eventDate') = ${eventDate}`
    ),
  });

  if (existing) return existing;

  const [inserted] = await db
    .insert(aiInsights)
    .values({
      userId,
      type: "alert",
      category: "market",
      title,
      content,
      severity,
      metadata: {
        eventTitle,
        eventDate,
        ...metadata,
      },
    })
    .returning();

  return inserted;
}
