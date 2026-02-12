"use client";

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

const PLACEHOLDER_ACCOUNTS = [
  { id: "1", name: "FTMO Challenge #1", type: "Prop Challenge", color: "var(--session-london)" },
  { id: "2", name: "Personal Live", type: "Personal", color: "var(--brand-primary)" },
];

export function AccountSwitcher() {
  const activeAccount = PLACEHOLDER_ACCOUNTS[0];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          className="h-7 cursor-pointer gap-1.5 border-[var(--border-default)] bg-[var(--bg-card)] px-2.5 text-[12px] font-medium text-[var(--text-secondary)] transition-colors duration-150 hover:border-[var(--brand-border)]"
        >
          <Wallet className="h-3 w-3 text-[var(--text-faint)]" />
          <span className="hidden truncate max-w-[120px] sm:inline">{activeAccount.name}</span>
          <ChevronsUpDown className="h-3 w-3 text-[var(--text-faint)]" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[220px]">
        <DropdownMenuLabel className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-faint)]">
          Trading Accounts
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {PLACEHOLDER_ACCOUNTS.map((account) => (
          <DropdownMenuItem key={account.id} className="cursor-pointer gap-3 py-2">
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: account.color }}
            />
            <div className="flex flex-col gap-0">
              <span className="text-[12.5px] font-medium">{account.name}</span>
              <span className="text-[10px] text-[var(--text-faint)]">
                {account.type}
              </span>
            </div>
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem className="cursor-pointer gap-2 text-[var(--text-muted)]">
          <Plus className="h-3.5 w-3.5" />
          <span className="text-[12px]">Add Account</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
