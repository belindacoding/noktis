import { auth } from "@clerk/nextjs/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { buildTradingContext } from "@/lib/ai/build-trading-context";

export async function GET(req: Request) {
  const { userId: clerkId } = await auth();
  if (!clerkId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await db.query.users.findFirst({
    where: eq(users.clerkId, clerkId),
  });
  if (!user) {
    return Response.json({ error: "User not found" }, { status: 404 });
  }

  const { searchParams } = new URL(req.url);
  const accountId = searchParams.get("accountId") ?? undefined;

  try {
    const summary = await buildTradingContext(user.id, accountId);
    const suggestions: string[] = [];

    // Always include a general question
    suggestions.push("How am I doing this week?");

    // Trend-based
    if (summary.recentTrend === "declining") {
      suggestions.push("Why is my performance declining?");
    } else if (summary.recentTrend === "improving") {
      suggestions.push("What's driving my improvement?");
    }

    // Best/worst pair
    if (summary.bestPair.symbol !== "N/A") {
      suggestions.push(
        `What makes ${summary.bestPair.symbol} my best pair?`
      );
    }
    if (
      summary.worstPair.symbol !== "N/A" &&
      summary.worstPair.symbol !== summary.bestPair.symbol
    ) {
      suggestions.push(
        `How can I improve my ${summary.worstPair.symbol} trading?`
      );
    }

    // Worst session
    const sessionEntries = Object.entries(summary.sessionBreakdown);
    if (sessionEntries.length > 0) {
      const worstSession = sessionEntries
        .filter(([, data]) => data.trades >= 3)
        .sort((a, b) => a[1].winRate - b[1].winRate)[0];
      if (worstSession && worstSession[1].winRate < 0.4) {
        const sessionLabel = worstSession[0]
          .replace(/_/g, " ")
          .replace(/\b\w/g, (c) => c.toUpperCase());
        suggestions.push(
          `Should I stop trading the ${sessionLabel} session?`
        );
      }
    }

    // Prop firm
    if (summary.propFirmStatus) {
      suggestions.push("How's my prop firm compliance looking?");
    }

    // Emotion-based
    if (summary.emotionBreakdown["revenge"]) {
      suggestions.push("Am I revenge trading?");
    }

    // Cap at 6 suggestions
    return Response.json({ data: suggestions.slice(0, 6) });
  } catch {
    // Graceful fallback with generic suggestions
    return Response.json({
      data: [
        "How am I doing this week?",
        "What sessions should I avoid?",
        "What's my best currency pair?",
        "Am I revenge trading?",
      ],
    });
  }
}
