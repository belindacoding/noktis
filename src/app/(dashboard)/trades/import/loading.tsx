import { Skeleton } from "@/components/ui/skeleton";

export default function TradeImportLoading() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <Skeleton className="h-7 w-32 bg-[var(--bg-subtle)]" />
        <Skeleton className="mt-2 h-4 w-56 bg-[var(--bg-subtle)]" />
      </div>

      {/* Upload card */}
      <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-7">
        <Skeleton className="h-[300px] w-full rounded-lg bg-[var(--bg-subtle)]" />
      </div>
    </div>
  );
}
