import { Skeleton } from "@/components/ui/skeleton";

export default function TradesLoading() {
  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <Skeleton className="h-6 w-24 bg-[var(--bg-subtle)]" />
          <Skeleton className="mt-2 h-4 w-56 bg-[var(--bg-subtle)]" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-8 w-20 rounded-lg bg-[var(--bg-subtle)]" />
          <Skeleton className="h-8 w-24 rounded-lg bg-[var(--bg-subtle)]" />
        </div>
      </div>

      {/* Filter bar skeleton */}
      <div className="flex gap-2">
        <Skeleton className="h-8 w-36 rounded-lg bg-[var(--bg-subtle)]" />
        <Skeleton className="h-8 w-24 rounded-lg bg-[var(--bg-subtle)]" />
        <Skeleton className="h-8 w-28 rounded-lg bg-[var(--bg-subtle)]" />
        <Skeleton className="h-8 w-28 rounded-lg bg-[var(--bg-subtle)]" />
      </div>

      {/* Table skeleton */}
      <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)]">
        {/* Header row */}
        <div className="flex gap-4 border-b border-[var(--border-default)] px-4 py-3">
          {Array.from({ length: 7 }).map((_, i) => (
            <Skeleton
              key={i}
              className="h-3 flex-1 bg-[var(--bg-subtle)]"
            />
          ))}
        </div>
        {/* Data rows */}
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className="flex gap-4 border-b border-[var(--border-subtle)] px-4 py-3"
          >
            {Array.from({ length: 7 }).map((_, j) => (
              <Skeleton
                key={j}
                className="h-4 flex-1 bg-[var(--bg-subtle)]"
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
