import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getRedis, rateLimit } from "@/lib/redis";
import { generateDashboardIntel, type DashboardIntel } from "@/lib/ai/dashboard-intel";
import { dashboardIntelQuerySchema } from "@/lib/validations/ai";
import { detectSession } from "@/lib/utils/forex";

export async function GET(req: Request) {
  const { userId: clerkId } = await auth();
  if (!clerkId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await db.query.users.findFirst({
    where: eq(users.clerkId, clerkId),
  });
  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  // Parse query params
  const { searchParams } = new URL(req.url);
  const parsed = dashboardIntelQuerySchema.safeParse({
    accountId: searchParams.get("accountId") ?? undefined,
  });
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const { accountId } = parsed.data;

  // Rate limit: 5 per hour per user
  const { allowed, remaining } = await rateLimit(
    `dashboard_intel:${user.id}`,
    5,
    60 * 60 * 1000,
  );
  if (!allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Try again later." },
      { status: 429, headers: { "X-RateLimit-Remaining": "0" } },
    );
  }

  const redis = getRedis();
  const now = new Date();
  const dateStr = now.toISOString().slice(0, 10);
  const currentSession = detectSession(now);

  const briefingKey = `daily_briefing:${user.id}:${accountId ?? "all"}:${dateStr}`;
  const nudgeKey = `session_nudge:${user.id}:${accountId ?? "all"}:${currentSession}:${dateStr}`;

  // Check cache
  if (redis) {
    try {
      const [cachedBriefing, cachedNudge] = await Promise.all([
        redis.get<string>(briefingKey),
        redis.get<string | null>(nudgeKey),
      ]);

      // Both cached — return immediately
      if (cachedBriefing !== null && cachedNudge !== undefined && cachedNudge !== null) {
        const data: DashboardIntel & { cached: boolean } = {
          briefing: cachedBriefing,
          sessionNudge: cachedNudge === "__null__" ? null : cachedNudge,
          session: currentSession,
          generatedAt: now.toISOString(),
          cached: true,
        };
        return NextResponse.json({ data, meta: { remaining } });
      }
    } catch {
      // Cache read failed — continue to generate
    }
  }

  // Generate fresh intel
  try {
    const intel = await generateDashboardIntel({
      userId: user.id,
      accountId,
    });

    // Cache results
    if (redis && intel.briefing) {
      try {
        await Promise.all([
          redis.set(briefingKey, intel.briefing, { ex: 86400 }), // 24h
          redis.set(nudgeKey, intel.sessionNudge ?? "__null__", { ex: 14400 }), // 4h
        ]);
      } catch {
        // Cache write failure is non-critical
      }
    }

    return NextResponse.json({
      data: { ...intel, cached: false },
      meta: { remaining },
    });
  } catch (error) {
    console.error("Dashboard intel generation failed:", error);
    return NextResponse.json(
      { error: "Failed to generate intelligence. Please try again." },
      { status: 500 },
    );
  }
}
