import { auth } from "@clerk/nextjs/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getTradeById } from "@/db/queries/trades";
import { getAccountById } from "@/db/queries/accounts";
import {
  TradeSummaryCard,
  EntryExitCard,
  TimingCard,
  PsychologyCard,
  MetadataCard,
} from "@/components/trades/trade-detail-cards";
import { DeleteTradeButton } from "@/components/trades/delete-trade-button";
import { cn } from "@/lib/utils";

export default async function TradeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { userId: clerkId } = await auth();
  if (!clerkId) notFound();

  const user = await db.query.users.findFirst({
    where: eq(users.clerkId, clerkId),
  });
  if (!user) notFound();

  const { id } = await params;
  const trade = await getTradeById(id);

  if (!trade || trade.userId !== user.id) notFound();

  const account = await getAccountById(trade.accountId);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/trades">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-[var(--text-muted)]"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-[20px] font-bold tracking-tight text-[var(--text-primary)]">
                {trade.symbol}
              </h1>
              <span
                className={cn(
                  "rounded-sm px-1.5 py-0.5 text-[10px] font-semibold uppercase",
                  trade.direction === "long"
                    ? "bg-[var(--color-profit-bg)] text-[var(--color-profit)] border border-[var(--color-profit-border)]"
                    : "bg-[var(--color-loss-bg)] text-[var(--color-loss)] border border-[var(--color-loss-border)]"
                )}
              >
                {trade.direction}
              </span>
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-[10px] font-medium",
                  trade.status === "closed" &&
                    "bg-[var(--bg-subtle)] text-[var(--text-secondary)]",
                  trade.status === "open" &&
                    "bg-[var(--color-info-bg)] text-[var(--color-info)] border border-[var(--color-info-border)]",
                  trade.status === "cancelled" &&
                    "bg-[var(--color-warning-bg)] text-[var(--color-warning)] border border-[var(--color-warning-border)]"
                )}
              >
                {trade.status}
              </span>
            </div>
            {account && (
              <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">
                {account.name}
              </p>
            )}
          </div>
        </div>
        <DeleteTradeButton tradeId={trade.id} symbol={trade.symbol} />
      </div>

      {/* Card grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <TradeSummaryCard trade={trade} />
        <EntryExitCard trade={trade} />
        <TimingCard trade={trade} />
        <PsychologyCard trade={trade} />
      </div>

      {/* Metadata */}
      <MetadataCard trade={trade} />
    </div>
  );
}
