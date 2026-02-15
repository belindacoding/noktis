import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import {
  getAccountsByUserId,
  getTradeCountsByAccountIds,
} from "@/db/queries/accounts";
import { getUserByClerkId } from "@/db/queries/users";
import { AccountList } from "@/components/settings/account-list";

export default async function SettingsAccountsPage() {
  const { userId: clerkId } = await auth();
  if (!clerkId) redirect("/sign-in");

  const user = await getUserByClerkId(clerkId);
  if (!user) redirect("/sign-in");

  const accounts = await getAccountsByUserId(user.id);
  const tradeCounts = await getTradeCountsByAccountIds(
    accounts.map((a) => a.id)
  );

  const accountsWithCounts = accounts.map((account) => ({
    id: account.id,
    name: account.name,
    accountType: account.accountType,
    broker: account.broker,
    platform: account.platform,
    initialBalance: account.initialBalance,
    currentBalance: account.currentBalance,
    currency: account.currency,
    isActive: account.isActive,
    tradeCount: tradeCounts.get(account.id) ?? 0,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">
          Account Management
        </h1>
        <p className="mt-1 text-[13.5px] text-[var(--text-muted)]">
          Manage your linked trading accounts
        </p>
      </div>

      <AccountList accounts={accountsWithCounts} />
    </div>
  );
}
