import { Skeleton } from "@/components/ui/skeleton";

export default function PairsAnalyticsLoading() {
  return (
    <div className="space-y-5">
      {/* Header */}
      <div>
        <Skeleton className="h-6 w-40 bg-[var(--bg-subtle)]" />
        <Skeleton className="mt-2 h-4 w-56 bg-[var(--bg-subtle)]" />
      </div>

      {/* Filter bar */}
      <div className="flex gap-2">
        <Skeleton className="h-8 w-48 rounded-lg bg-[var(--bg-subtle)]" />
        <Skeleton className="h-8 w-28 rounded-lg bg-[var(--bg-subtle)]" />
      </div>

      {/* Chart area */}
      <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5">
        <Skeleton className="h-4 w-32 bg-[var(--bg-subtle)]" />
        <Skeleton className="mt-4 h-[280px] w-full rounded-lg bg-[var(--bg-subtle)]" />
      </div>

      {/* Table */}
      <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5">
        <Skeleton className="h-4 w-24 bg-[var(--bg-subtle)]" />
        <div className="mt-4 space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-8 w-full rounded bg-[var(--bg-subtle)]" />
          ))}
        </div>
      </div>
    </div>
  );
}
