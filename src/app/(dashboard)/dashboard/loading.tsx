import { Skeleton } from "@/components/ui/skeleton";

export default function DashboardLoading() {
  return (
    <div className="space-y-5">
      {/* Header skeleton */}
      <div>
        <Skeleton className="h-6 w-48 bg-[var(--bg-subtle)]" />
        <Skeleton className="mt-2 h-4 w-72 bg-[var(--bg-subtle)]" />
      </div>

      {/* Account summary strip */}
      <div className="flex gap-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="min-w-[200px] flex-1 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4"
          >
            <div className="flex items-center gap-2">
              <Skeleton className="h-2 w-2 rounded-full bg-[var(--bg-subtle)]" />
              <Skeleton className="h-3 w-24 bg-[var(--bg-subtle)]" />
            </div>
            <div className="mt-2 flex items-center justify-between">
              <Skeleton className="h-3 w-16 bg-[var(--bg-subtle)]" />
              <Skeleton className="h-3 w-14 bg-[var(--bg-subtle)]" />
            </div>
          </div>
        ))}
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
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

      {/* Session timeline skeleton */}
      <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)]">
        <div className="px-5 py-3">
          <Skeleton className="h-4 w-32 bg-[var(--bg-subtle)]" />
        </div>
        <div className="px-5 pb-4">
          <Skeleton className="h-5 w-full rounded bg-[var(--bg-subtle)]" />
          <Skeleton className="mt-1 h-5 w-full rounded bg-[var(--bg-subtle)]" />
          <div className="mt-1.5 flex justify-between">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-3 w-5 bg-[var(--bg-subtle)]" />
            ))}
          </div>
        </div>
      </div>

      {/* AI Intelligence skeleton */}
      <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)]">
        <div className="border-b border-[var(--border-subtle)] px-5 py-3">
          <Skeleton className="h-4 w-28 bg-[var(--bg-subtle)]" />
        </div>
        <div className="grid grid-cols-1 gap-4 p-4 md:grid-cols-2">
          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <Skeleton className="h-4 w-4 rounded bg-[var(--bg-subtle)]" />
              <Skeleton className="h-3.5 w-24 bg-[var(--bg-subtle)]" />
            </div>
            <Skeleton className="h-3 w-full bg-[var(--bg-subtle)]" />
            <Skeleton className="h-3 w-4/5 bg-[var(--bg-subtle)]" />
          </div>
          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <Skeleton className="h-4 w-4 rounded bg-[var(--bg-subtle)]" />
              <Skeleton className="h-3.5 w-24 bg-[var(--bg-subtle)]" />
            </div>
            <Skeleton className="h-3 w-full bg-[var(--bg-subtle)]" />
            <Skeleton className="h-3 w-3/5 bg-[var(--bg-subtle)]" />
          </div>
        </div>
      </div>

      {/* Three-column layout */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[2fr_1fr_1fr]">
        {/* Left: Open positions / recent trades */}
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)]">
          <div className="border-b border-[var(--border-subtle)] px-5 py-3">
            <Skeleton className="h-4 w-32 bg-[var(--bg-subtle)]" />
          </div>
          <div className="divide-y divide-[var(--border-subtle)]">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex items-center justify-between px-5 py-3">
                <div className="flex items-center gap-3">
                  <Skeleton className="h-6 w-6 rounded bg-[var(--bg-subtle)]" />
                  <div>
                    <Skeleton className="h-3 w-16 bg-[var(--bg-subtle)]" />
                    <Skeleton className="mt-1 h-2.5 w-12 bg-[var(--bg-subtle)]" />
                  </div>
                </div>
                <div className="text-right">
                  <Skeleton className="h-3 w-14 bg-[var(--bg-subtle)]" />
                  <Skeleton className="mt-1 h-2.5 w-12 bg-[var(--bg-subtle)]" />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Middle: Performance card */}
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)]">
          <div className="border-b border-[var(--border-subtle)] px-5 py-3">
            <Skeleton className="h-4 w-24 bg-[var(--bg-subtle)]" />
          </div>
          <div className="divide-y divide-[var(--border-subtle)]">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex items-center justify-between px-5 py-2.5">
                <Skeleton className="h-3 w-16 bg-[var(--bg-subtle)]" />
                <Skeleton className="h-3 w-20 bg-[var(--bg-subtle)]" />
              </div>
            ))}
          </div>
        </div>

        {/* Right: Journal */}
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)]">
          <div className="border-b border-[var(--border-subtle)] px-5 py-3">
            <Skeleton className="h-4 w-24 bg-[var(--bg-subtle)]" />
          </div>
          <div className="p-4">
            <Skeleton className="h-20 w-full rounded-lg bg-[var(--bg-subtle)]" />
          </div>
        </div>
      </div>
    </div>
  );
}
