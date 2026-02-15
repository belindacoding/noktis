"use client";

import { useRouter } from "next/navigation";
import { ChevronsUpDown, Plus, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useFilterStore } from "@/stores/filter-store";

const TYPE_COLORS: Record<string, string> = {
  prop_challenge: "var(--session-london)",
  prop_funded: "var(--color-profit)",
  personal: "var(--brand-primary)",
  demo: "var(--color-info)",
};

const TYPE_LABELS: Record<string, string> = {
  prop_challenge: "Prop Challenge",
  prop_funded: "Prop Funded",
  personal: "Personal",
  demo: "Demo",
};

interface AccountSwitcherProps {
  accounts: { id: string; name: string; accountType: string }[];
}

export function AccountSwitcher({ accounts }: AccountSwitcherProps) {
  const router = useRouter();
  const { accountId, setAccountId } = useFilterStore();

  const activeAccount = accounts.find((a) => a.id === accountId) || accounts[0];
  const displayAccounts = accounts.length > 0 ? accounts : [];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          className="h-8 cursor-pointer gap-1.5 border-[var(--border-default)] bg-[var(--bg-card)] px-2.5 text-[13px] font-medium text-[var(--text-secondary)] transition-colors duration-150 hover:border-[var(--brand-border)]"
        >
          <Wallet className="h-3.5 w-3.5 text-[var(--text-muted)]" />
          <span className="hidden truncate max-w-[120px] sm:inline">
            {activeAccount?.name || "All Accounts"}
          </span>
          <ChevronsUpDown className="h-3.5 w-3.5 text-[var(--text-muted)]" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[220px]">
        <DropdownMenuLabel className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Trading Accounts
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {displayAccounts.length === 0 ? (
          <DropdownMenuItem disabled className="text-[13px] text-[var(--text-muted)]">
            No accounts yet
          </DropdownMenuItem>
        ) : (
          displayAccounts.map((account) => (
            <DropdownMenuItem
              key={account.id}
              className="cursor-pointer gap-3 py-2"
              onClick={() => setAccountId(account.id)}
            >
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{
                  backgroundColor:
                    TYPE_COLORS[account.accountType] || "var(--brand-primary)",
                }}
              />
              <div className="flex flex-col gap-0">
                <span className="text-[13px] font-medium">{account.name}</span>
                <span className="text-[11px] text-[var(--text-muted)]">
                  {TYPE_LABELS[account.accountType] || account.accountType}
                </span>
              </div>
            </DropdownMenuItem>
          ))
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="cursor-pointer gap-2 text-[var(--text-muted)]"
          onClick={() => router.push("/accounts")}
        >
          <Plus className="h-3.5 w-3.5" />
          <span className="text-[13px]">Add Account</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
