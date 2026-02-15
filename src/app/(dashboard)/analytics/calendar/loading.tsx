import { Skeleton } from "@/components/ui/skeleton";

export default function CalendarAnalyticsLoading() {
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

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5"
          >
            <Skeleton className="h-3 w-16 bg-[var(--bg-subtle)]" />
            <Skeleton className="mt-3 h-7 w-20 bg-[var(--bg-subtle)]" />
          </div>
        ))}
      </div>

      {/* Calendar + chart */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5">
          <Skeleton className="h-4 w-32 bg-[var(--bg-subtle)]" />
          <Skeleton className="mt-4 h-[240px] w-full rounded-lg bg-[var(--bg-subtle)]" />
        </div>
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5">
          <Skeleton className="h-4 w-32 bg-[var(--bg-subtle)]" />
          <Skeleton className="mt-4 h-[240px] w-full rounded-lg bg-[var(--bg-subtle)]" />
        </div>
      </div>
    </div>
  );
}
