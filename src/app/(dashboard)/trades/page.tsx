import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Plus, Upload } from "lucide-react";
import { getFilteredTrades } from "@/db/queries/trades";
import { getAccountsByUserId } from "@/db/queries/accounts";
import { TradeFilters } from "@/components/trades/trade-filters";
import { TradeTable } from "@/components/trades/trade-table";

export default async function TradesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { userId: clerkId } = await auth();
  if (!clerkId) notFound();

  const user = await db.query.users.findFirst({
    where: eq(users.clerkId, clerkId),
  });
  if (!user) notFound();

  const params = await searchParams;

  const filters = {
    accountId: params.accountId || undefined,
    symbol: params.symbol || undefined,
    session: params.session || undefined,
    direction: params.direction || undefined,
    status: params.status || undefined,
    sortBy: params.sortBy || undefined,
    sortDir: (params.sortDir as "asc" | "desc") || undefined,
    page: params.page ? parseInt(params.page) : undefined,
    pageSize: params.pageSize ? parseInt(params.pageSize) : undefined,
  };

  const [{ trades, total }, accounts] = await Promise.all([
    getFilteredTrades(user.id, filters),
    getAccountsByUserId(user.id),
  ]);

  const page = filters.page || 1;
  const pageSize = filters.pageSize || 20;
  const totalPages = Math.ceil(total / pageSize);

  // Collect unique symbols for the filter dropdown
  const symbols = [...new Set(trades.map((t) => t.symbol))].sort();

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[20px] font-bold tracking-tight text-[var(--text-primary)]">
            Trades
          </h1>
          <p className="mt-0.5 text-[13px] text-[var(--text-muted)]">
            View and manage your trade history
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/trades/import">
            <Button variant="outline" size="sm" className="gap-2 border-[var(--border-default)]">
              <Upload className="h-3.5 w-3.5" />
              Import
            </Button>
          </Link>
          <Button size="sm" className="gap-2">
            <Plus className="h-3.5 w-3.5" />
            New Trade
          </Button>
        </div>
      </div>

      <TradeFilters
        accounts={accounts.map((a) => ({ id: a.id, name: a.name }))}
        symbols={symbols}
      />

      <TradeTable
        trades={trades.map((t) => ({
          ...t,
          openedAt: t.openedAt.toISOString(),
        }))}
        page={page}
        pageSize={pageSize}
        total={total}
        totalPages={totalPages}
      />
    </div>
  );
}
