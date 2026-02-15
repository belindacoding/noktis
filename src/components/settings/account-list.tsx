"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Trash2, Loader2, Plus } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";

const ACCOUNT_TYPE_LABELS: Record<string, string> = {
  prop_challenge: "Prop Challenge",
  prop_funded: "Prop Funded",
  personal: "Personal",
  demo: "Demo",
};

const ACCOUNT_TYPE_COLORS: Record<string, string> = {
  prop_challenge:
    "bg-amber-500/10 text-amber-700 dark:text-amber-400",
  prop_funded:
    "bg-green-500/10 text-green-700 dark:text-green-400",
  personal:
    "bg-blue-500/10 text-blue-700 dark:text-blue-400",
  demo:
    "bg-[var(--text-muted)]/10 text-[var(--text-muted)]",
};

interface Account {
  id: string;
  name: string;
  accountType: string;
  broker: string | null;
  platform: string | null;
  initialBalance: string;
  currentBalance: string | null;
  currency: string;
  isActive: boolean;
  tradeCount: number;
}

interface AccountListProps {
  accounts: Account[];
}

export function AccountList({ accounts }: AccountListProps) {
  const router = useRouter();
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [deletingAccount, setDeletingAccount] = useState<Account | null>(null);
  const [editName, setEditName] = useState("");
  const [editBroker, setEditBroker] = useState("");
  const [editPlatform, setEditPlatform] = useState("");
  const [loading, setLoading] = useState(false);

  function openEdit(account: Account) {
    setEditingAccount(account);
    setEditName(account.name);
    setEditBroker(account.broker || "");
    setEditPlatform(account.platform || "");
  }

  async function handleSaveEdit() {
    if (!editingAccount) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/accounts/${editingAccount.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editName,
          broker: editBroker || undefined,
          platform: editPlatform || undefined,
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to update account");
      }
      toast.success("Account updated");
      setEditingAccount(null);
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update account"
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete() {
    if (!deletingAccount) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/accounts/${deletingAccount.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to delete account");
      }
      toast.success(`${deletingAccount.name} deleted`);
      setDeletingAccount(null);
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to delete account"
      );
    } finally {
      setLoading(false);
    }
  }

  if (accounts.length === 0) {
    return (
      <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-7">
        <div className="flex flex-col items-center justify-center py-10 text-center">
          <p className="text-[14px] font-medium text-[var(--text-primary)]">
            No trading accounts yet
          </p>
          <p className="mt-1 text-[13px] text-[var(--text-muted)]">
            Add a trading account to start tracking your trades.
          </p>
          <Link href="/accounts">
            <Button className="mt-4 cursor-pointer gap-1.5 rounded-lg bg-[var(--brand-primary)] text-[13px] font-semibold text-white transition-all duration-200 hover:bg-[var(--brand-primary-hover)]">
              <Plus className="h-4 w-4" />
              Add Account
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-3">
        {accounts.map((account) => (
          <div
            key={account.id}
            className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="truncate text-[14px] font-semibold text-[var(--text-primary)]">
                    {account.name}
                  </p>
                  <Badge
                    variant="secondary"
                    className={`text-[11px] ${ACCOUNT_TYPE_COLORS[account.accountType] || ""}`}
                  >
                    {ACCOUNT_TYPE_LABELS[account.accountType] ||
                      account.accountType}
                  </Badge>
                  {!account.isActive && (
                    <Badge
                      variant="secondary"
                      className="bg-[var(--text-muted)]/10 text-[11px] text-[var(--text-muted)]"
                    >
                      Inactive
                    </Badge>
                  )}
                </div>

                <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px] text-[var(--text-muted)]">
                  {account.broker && <span>{account.broker}</span>}
                  {account.platform && (
                    <span className="uppercase">{account.platform}</span>
                  )}
                  <span>
                    Balance:{" "}
                    {Number(
                      account.currentBalance || account.initialBalance
                    ).toLocaleString("en-US", {
                      style: "currency",
                      currency: account.currency,
                    })}
                  </span>
                  <span>
                    {account.tradeCount}{" "}
                    {account.tradeCount === 1 ? "trade" : "trades"}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => openEdit(account)}
                  className="gap-1.5 text-[12.5px] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setDeletingAccount(account)}
                  className="gap-1.5 text-[12.5px] text-[var(--color-loss)] hover:bg-[var(--color-loss-bg)] hover:text-[var(--color-loss)]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Edit Dialog */}
      <Dialog
        open={!!editingAccount}
        onOpenChange={(v) => {
          if (!v) setEditingAccount(null);
        }}
      >
        <DialogContent className="border-[var(--border-default)] bg-[var(--bg-card)]">
          <DialogHeader>
            <DialogTitle className="text-[var(--text-primary)]">
              Edit Account
            </DialogTitle>
            <DialogDescription className="text-[var(--text-muted)]">
              Update the details for this trading account.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-[13px] font-medium text-[var(--text-secondary)]">
                Account Name
              </label>
              <Input
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-primary)]"
              />
            </div>

            <div className="space-y-2">
              <label className="text-[13px] font-medium text-[var(--text-secondary)]">
                Broker
              </label>
              <Input
                value={editBroker}
                onChange={(e) => setEditBroker(e.target.value)}
                placeholder="e.g. IC Markets"
                className="border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-primary)]"
              />
            </div>

            <div className="space-y-2">
              <label className="text-[13px] font-medium text-[var(--text-secondary)]">
                Platform
              </label>
              <Select
                value={editPlatform}
                onValueChange={setEditPlatform}
              >
                <SelectTrigger className="w-full border-[var(--border-default)] bg-[var(--bg-surface)] text-[13.5px] text-[var(--text-primary)]">
                  <SelectValue placeholder="Select platform" />
                </SelectTrigger>
                <SelectContent className="border-[var(--border-default)] bg-[var(--bg-card)]">
                  <SelectItem value="mt4">MT4</SelectItem>
                  <SelectItem value="mt5">MT5</SelectItem>
                  <SelectItem value="ctrader">cTrader</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setEditingAccount(null)}
              disabled={loading}
              className="border-[var(--border-default)]"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSaveEdit}
              disabled={loading || !editName.trim()}
              className="cursor-pointer rounded-lg bg-[var(--brand-primary)] text-[13px] font-semibold text-white transition-all duration-200 hover:bg-[var(--brand-primary-hover)]"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save Changes"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={!!deletingAccount}
        onOpenChange={(v) => {
          if (!v) setDeletingAccount(null);
        }}
      >
        <DialogContent className="border-[var(--border-default)] bg-[var(--bg-card)]">
          <DialogHeader>
            <DialogTitle className="text-[var(--text-primary)]">
              Delete Account
            </DialogTitle>
            <DialogDescription className="text-[var(--text-muted)]">
              Are you sure you want to delete &ldquo;{deletingAccount?.name}
              &rdquo;? This will permanently delete all{" "}
              {deletingAccount?.tradeCount || 0} trades associated with this
              account. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeletingAccount(null)}
              disabled={loading}
              className="border-[var(--border-default)]"
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                "Delete Account"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
