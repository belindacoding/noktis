import { auth } from "@clerk/nextjs/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getAccountsByUserId, getTradeCountsByAccountIds } from "@/db/queries/accounts";
import { AccountCard } from "@/components/accounts/account-card";
import { CreateAccountDialog } from "@/components/accounts/create-account-dialog";
import { Wallet } from "lucide-react";

export default async function AccountsPage() {
  let accounts: Awaited<ReturnType<typeof getAccountsByUserId>> = [];
  let tradeCountMap = new Map<string, number>();

  try {
    const { userId: clerkId } = await auth();
    if (clerkId) {
      const user = await db.query.users.findFirst({
        where: eq(users.clerkId, clerkId),
      });
      if (user) {
        accounts = await getAccountsByUserId(user.id);
        tradeCountMap = await getTradeCountsByAccountIds(
          accounts.map((a) => a.id)
        );
      }
    }
  } catch {
    // DB not available — show empty state
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[20px] font-bold tracking-tight text-[var(--text-primary)]">
            Trading Accounts
          </h1>
          <p className="mt-0.5 text-[13px] text-[var(--text-muted)]">
            Manage your trading accounts and prop firm challenges
          </p>
        </div>
        <CreateAccountDialog />
      </div>

      {accounts.length === 0 ? (
        <div className="flex h-[300px] flex-col items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)]">
          <Wallet className="mb-3 h-8 w-8 text-[var(--text-faint)]" />
          <p className="text-[13.5px] text-[var(--text-muted)]">
            No accounts yet. Add your first trading account to get started.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {accounts.map((account) => (
            <AccountCard
              key={account.id}
              account={account}
              tradeCount={tradeCountMap.get(account.id) ?? 0}
            />
          ))}
        </div>
      )}
    </div>
  );
}
