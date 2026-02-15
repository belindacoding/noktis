import { Skeleton } from "@/components/ui/skeleton";

export default function PropFirmLoading() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <Skeleton className="h-7 w-48 bg-[var(--bg-subtle)]" />
          <Skeleton className="mt-2 h-4 w-64 bg-[var(--bg-subtle)]" />
        </div>
        <Skeleton className="h-8 w-32 rounded-lg bg-[var(--bg-subtle)]" />
      </div>

      {/* Status banner */}
      <Skeleton className="h-14 w-full rounded-xl bg-[var(--bg-subtle)]" />

      {/* Gauge cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5"
          >
            <Skeleton className="h-3 w-20 bg-[var(--bg-subtle)]" />
            <Skeleton className="mx-auto mt-4 h-24 w-24 rounded-full bg-[var(--bg-subtle)]" />
            <Skeleton className="mx-auto mt-3 h-5 w-16 bg-[var(--bg-subtle)]" />
          </div>
        ))}
      </div>

      {/* Two-column grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5">
          <Skeleton className="h-4 w-24 bg-[var(--bg-subtle)]" />
          <div className="mt-4 space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-8 w-full rounded bg-[var(--bg-subtle)]" />
            ))}
          </div>
        </div>
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5">
          <Skeleton className="h-4 w-28 bg-[var(--bg-subtle)]" />
          <div className="mt-4 space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-8 w-full rounded bg-[var(--bg-subtle)]" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
