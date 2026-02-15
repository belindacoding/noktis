"use client";

import { useState } from "react";
import { Loader2, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

export function DeleteAccountDialog() {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [confirmation, setConfirmation] = useState("");

  const confirmed = confirmation === "DELETE";

  async function handleDelete() {
    if (!confirmed) return;
    setLoading(true);
    try {
      const res = await fetch("/api/settings/account", { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to delete account");
      }
      toast.success("Account deleted. Redirecting...");
      window.location.href = "/";
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to delete account"
      );
      setLoading(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (!v) setConfirmation("");
      }}
    >
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          className="cursor-pointer gap-1.5 text-[13px] text-[var(--color-loss)] hover:bg-[var(--color-loss-bg)] hover:text-[var(--color-loss)]"
        >
          <AlertTriangle className="h-3.5 w-3.5" />
          Delete Account
        </Button>
      </DialogTrigger>
      <DialogContent className="border-[var(--border-default)] bg-[var(--bg-card)]">
        <DialogHeader>
          <DialogTitle className="text-[var(--text-primary)]">
            Delete Your Account
          </DialogTitle>
          <DialogDescription className="text-[var(--text-muted)]">
            This will permanently delete your Noktis account, including all
            trading accounts, trades, analytics, and AI insights. This action
            cannot be undone.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <label className="text-[13px] font-medium text-[var(--text-secondary)]">
            Type <span className="font-bold text-[var(--text-primary)]">DELETE</span> to confirm
          </label>
          <Input
            value={confirmation}
            onChange={(e) => setConfirmation(e.target.value)}
            placeholder="DELETE"
            className="border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-primary)]"
          />
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => setOpen(false)}
            disabled={loading}
            className="border-[var(--border-default)]"
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={handleDelete}
            disabled={loading || !confirmed}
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
  );
}
