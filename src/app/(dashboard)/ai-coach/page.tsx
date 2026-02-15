import { auth } from "@clerk/nextjs/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getInsightsByUserId, getUnreadInsights } from "@/db/queries/insights";
import { InsightsList } from "./insights-list";
import { Sparkles, MessageSquare } from "lucide-react";
import Link from "next/link";

export default async function AICoachPage() {
  let insights: Awaited<ReturnType<typeof getInsightsByUserId>> = [];
  let unreadCount = 0;

  try {
    const { userId: clerkId } = await auth();
    if (clerkId) {
      const user = await db.query.users.findFirst({
        where: eq(users.clerkId, clerkId),
      });
      if (user) {
        insights = await getInsightsByUserId(user.id);
        const unread = await getUnreadInsights(user.id);
        unreadCount = unread.length;
      }
    }
  } catch {
    // Auth/DB not configured — show empty state
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">
              AI Coach
            </h1>
            {unreadCount > 0 && (
              <span className="flex size-5 items-center justify-center rounded-full bg-[var(--brand-primary)] text-[10px] font-bold text-white">
                {unreadCount}
              </span>
            )}
          </div>
          <p className="mt-1 text-[13.5px] text-[var(--text-muted)]">
            AI-powered insights about your trading patterns
          </p>
        </div>

        <Link
          href="/ai-coach/chat"
          className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-default)] px-4 py-2 text-[13px] font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--brand-primary)] hover:text-[var(--text-primary)]"
        >
          <MessageSquare className="size-4" />
          Chat with Coach
        </Link>
      </div>

      <InsightsList initialInsights={insights} />
    </div>
  );
}
