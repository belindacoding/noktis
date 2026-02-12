import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";

export default function AccountsPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            Trading Accounts
          </h1>
          <p className="mt-1 text-[13.5px] text-[var(--text-muted)]">
            Manage your trading accounts and prop firm challenges
          </p>
        </div>
        <Button size="sm" className="gap-2">
          <Plus className="h-3.5 w-3.5" />
          Add Account
        </Button>
      </div>

      <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-7">
        <div className="flex h-[300px] items-center justify-center text-[13.5px] text-[var(--text-muted)]">
          No accounts yet. Add your first trading account to get started.
        </div>
      </div>
    </div>
  );
}
