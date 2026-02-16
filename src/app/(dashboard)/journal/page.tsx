import { auth } from "@clerk/nextjs/server";
import { getUserByClerkId } from "@/db/queries/users";
import { getJournalEntriesByMonth } from "@/db/queries/journal";
import { getClosedTradesByUserId } from "@/db/queries/trades";
import { JournalCalendar } from "@/components/journal/journal-calendar";
import { JournalEntriesList } from "@/components/journal/journal-entries-list";

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function JournalPage({ searchParams }: PageProps) {
  const resolvedParams = await searchParams;
  const now = new Date();
  const year =
    typeof resolvedParams.year === "string"
      ? parseInt(resolvedParams.year, 10) || now.getUTCFullYear()
      : now.getUTCFullYear();
  const month =
    typeof resolvedParams.month === "string"
      ? parseInt(resolvedParams.month, 10) || now.getUTCMonth() + 1
      : now.getUTCMonth() + 1;

  let entries: Awaited<ReturnType<typeof getJournalEntriesByMonth>> = [];
  let tradeCounts: Record<string, number> = {};

  try {
    const { userId: clerkId } = await auth();
    if (clerkId) {
      const user = await getUserByClerkId(clerkId);
      if (user) {
        const firstDay = new Date(year, month - 1, 1);
        const lastDay = new Date(year, month, 0, 23, 59, 59, 999);

        const [ents, allClosedTrades] = await Promise.all([
          getJournalEntriesByMonth(user.id, year, month),
          getClosedTradesByUserId(user.id),
        ]);
        entries = ents;

        for (const trade of allClosedTrades) {
          if (!trade.closedAt) continue;
          const closedDate = new Date(trade.closedAt);
          if (closedDate >= firstDay && closedDate <= lastDay) {
            const dateStr = closedDate.toISOString().slice(0, 10);
            tradeCounts[dateStr] = (tradeCounts[dateStr] ?? 0) + 1;
          }
        }
      }
    }
  } catch {
    // DB not available — show empty state
  }

  return (
    <div className="flex h-full flex-col gap-6">
      {/* Header */}
      <div className="shrink-0">
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">
          Trading Journal
        </h1>
        <p className="mt-1 text-[13.5px] text-[var(--text-muted)]">
          Daily reflections and trading plans
        </p>
      </div>

      {/* Calendar */}
      <JournalCalendar
        entries={entries}
        year={year}
        month={month}
        tradeCounts={tradeCounts}
      />

      {/* Entries List */}
      <div className="shrink-0 overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)]">
        <div className="border-b border-[var(--border-subtle)] px-5 py-3">
          <h2 className="text-[13px] font-semibold text-[var(--text-primary)]">
            Entries{" "}
            <span className="font-normal text-[var(--text-muted)]">
              ({entries.length})
            </span>
          </h2>
        </div>

        {entries.length === 0 ? (
          <div className="flex h-32 items-center justify-center text-[13px] text-[var(--text-muted)]">
            No journal entries this month. Click a day above to start.
          </div>
        ) : (
          <JournalEntriesList
            entries={entries}
            tradeCounts={tradeCounts}
          />
        )}
      </div>
    </div>
  );
}
