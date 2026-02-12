import { Skeleton } from "@/components/ui/skeleton";

export default function DashboardLoading() {
  return (
    <div className="space-y-5">
      {/* Header skeleton */}
      <div>
        <Skeleton className="h-6 w-48 bg-[var(--bg-subtle)]" />
        <Skeleton className="mt-2 h-4 w-72 bg-[var(--bg-subtle)]" />
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5"
          >
            <Skeleton className="h-3 w-20 bg-[var(--bg-subtle)]" />
            <Skeleton className="mt-3 h-7 w-28 bg-[var(--bg-subtle)]" />
            <Skeleton className="mt-2 h-3 w-16 bg-[var(--bg-subtle)]" />
          </div>
        ))}
      </div>

      {/* Chart areas */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {Array.from({ length: 2 }).map((_, i) => (
          <div
            key={i}
            className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5"
          >
            <Skeleton className="h-4 w-32 bg-[var(--bg-subtle)]" />
            <Skeleton className="mt-4 h-[200px] w-full rounded-lg bg-[var(--bg-subtle)]" />
          </div>
        ))}
      </div>
    </div>
  );
}
