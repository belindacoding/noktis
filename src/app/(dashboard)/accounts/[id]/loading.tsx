import { Skeleton } from "@/components/ui/skeleton";

export default function AccountDetailLoading() {
  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Skeleton className="h-8 w-8 rounded-lg bg-[var(--bg-subtle)]" />
        <div>
          <Skeleton className="h-6 w-48 bg-[var(--bg-subtle)]" />
          <Skeleton className="mt-1 h-3 w-28 bg-[var(--bg-subtle)]" />
        </div>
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

      {/* Info cards */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {Array.from({ length: 2 }).map((_, i) => (
          <div
            key={i}
            className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5"
          >
            <Skeleton className="h-3 w-24 bg-[var(--bg-subtle)]" />
            <div className="mt-4 space-y-2">
              {Array.from({ length: 5 }).map((_, j) => (
                <div key={j} className="flex justify-between">
                  <Skeleton className="h-4 w-28 bg-[var(--bg-subtle)]" />
                  <Skeleton className="h-4 w-20 bg-[var(--bg-subtle)]" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
