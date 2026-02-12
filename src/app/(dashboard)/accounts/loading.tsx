import { Skeleton } from "@/components/ui/skeleton";

export default function AccountsLoading() {
  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <Skeleton className="h-6 w-40 bg-[var(--bg-subtle)]" />
          <Skeleton className="mt-2 h-4 w-64 bg-[var(--bg-subtle)]" />
        </div>
        <Skeleton className="h-8 w-28 rounded-lg bg-[var(--bg-subtle)]" />
      </div>

      {/* Account cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)]"
          >
            <div className="h-[2px] w-full bg-[var(--bg-subtle)]" />
            <div className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <Skeleton className="h-4 w-36 bg-[var(--bg-subtle)]" />
                  <Skeleton className="mt-1 h-3 w-20 bg-[var(--bg-subtle)]" />
                </div>
                <Skeleton className="h-5 w-20 rounded-full bg-[var(--bg-subtle)]" />
              </div>
              <Skeleton className="mt-4 h-7 w-28 bg-[var(--bg-subtle)]" />
              <div className="mt-3 border-t border-[var(--border-subtle)] pt-3">
                <Skeleton className="h-3 w-16 bg-[var(--bg-subtle)]" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
