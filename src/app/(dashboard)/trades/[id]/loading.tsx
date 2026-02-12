import { Skeleton } from "@/components/ui/skeleton";

export default function TradeDetailLoading() {
  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Skeleton className="h-8 w-8 rounded-lg bg-[var(--bg-subtle)]" />
        <div>
          <Skeleton className="h-6 w-40 bg-[var(--bg-subtle)]" />
          <Skeleton className="mt-1 h-3 w-24 bg-[var(--bg-subtle)]" />
        </div>
      </div>

      {/* Card grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5"
          >
            <Skeleton className="h-3 w-20 bg-[var(--bg-subtle)]" />
            <Skeleton className="mt-4 h-8 w-32 bg-[var(--bg-subtle)]" />
            <div className="mt-4 space-y-2">
              {Array.from({ length: 3 }).map((_, j) => (
                <div key={j} className="flex justify-between">
                  <Skeleton className="h-4 w-24 bg-[var(--bg-subtle)]" />
                  <Skeleton className="h-4 w-16 bg-[var(--bg-subtle)]" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
