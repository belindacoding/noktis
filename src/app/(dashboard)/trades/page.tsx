import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Plus, Upload } from "lucide-react";

export default function TradesPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            Trades
          </h1>
          <p className="mt-1 text-[13.5px] text-[var(--text-muted)]">
            View and manage your trade history
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/trades/import">
            <Button variant="outline" size="sm" className="gap-2">
              <Upload className="h-3.5 w-3.5" />
              Import CSV
            </Button>
          </Link>
          <Button size="sm" className="gap-2">
            <Plus className="h-3.5 w-3.5" />
            New Trade
          </Button>
        </div>
      </div>

      <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-7">
        <div className="flex h-[400px] items-center justify-center text-[13.5px] text-[var(--text-muted)]">
          No trades yet. Add your first trade or import from CSV.
        </div>
      </div>
    </div>
  );
}
