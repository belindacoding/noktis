import { auth } from "@clerk/nextjs/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getClosedTradesByUserId, getClosedTradesByAccountId } from "@/db/queries/trades";
import { getActiveAccountsByUserId } from "@/db/queries/accounts";
import { calculatePairStats } from "@/lib/utils/analytics";
import { AnalyticsCard } from "@/components/analytics/analytics-card";
import { PairBreakdown } from "@/components/analytics/pair-breakdown";
import { FilterBar } from "@/components/analytics/filter-bar";
import { getDateRangeFromParams } from "@/lib/utils/date-range";

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function PairsAnalyticsPage({ searchParams }: PageProps) {
  const resolvedParams = await searchParams;
  let trades: Awaited<ReturnType<typeof getClosedTradesByUserId>> = [];
  let accountsList: { id: string; name: string }[] = [];

  try {
    const { userId: clerkId } = await auth();
    if (clerkId) {
      const user = await db.query.users.findFirst({
        where: eq(users.clerkId, clerkId),
      });
      if (user) {
        const accounts = await getActiveAccountsByUserId(user.id);
        accountsList = accounts.map((a) => ({ id: a.id, name: a.name }));

        const accountId = typeof resolvedParams.accountId === "string" ? resolvedParams.accountId : null;
        trades = accountId
          ? await getClosedTradesByAccountId(accountId)
          : await getClosedTradesByUserId(user.id);
      }
    }
  } catch {
    // DB not available
  }

  const { from } = getDateRangeFromParams(resolvedParams);
  const filteredTrades = from
    ? trades.filter((t) => new Date(t.openedAt) >= from)
    : trades;

  const pairStats = calculatePairStats(filteredTrades);

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Currency Pair Analysis</h1>
          <p className="mt-1 text-[13.5px] text-[var(--text-muted)]">
            Performance breakdown by currency pair
          </p>
        </div>
        <FilterBar accounts={accountsList} />
      </div>

      {pairStats.length > 0 ? (
        <>
          <AnalyticsCard title="Pair Performance">
            <PairBreakdown data={pairStats} height={320} maxPairs={12} showTable={false} />
          </AnalyticsCard>

          <AnalyticsCard title="All Pairs">
            <PairBreakdown data={pairStats} height={0} showTable={true} maxPairs={0} />
          </AnalyticsCard>
        </>
      ) : (
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-7">
          <div className="flex h-[400px] items-center justify-center text-[13.5px] text-[var(--text-muted)]">
            No pair data yet. Import trades to see pair performance.
          </div>
        </div>
      )}
    </div>
  );
}
