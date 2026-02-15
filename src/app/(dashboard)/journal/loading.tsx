import { Skeleton } from "@/components/ui/skeleton";

export default function JournalLoading() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <Skeleton className="h-7 w-44 bg-[var(--bg-subtle)]" />
        <Skeleton className="mt-2 h-4 w-64 bg-[var(--bg-subtle)]" />
      </div>

      {/* Calendar card */}
      <div className="overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)]">
        {/* Month navigator */}
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3">
          <Skeleton className="h-8 w-8 rounded bg-[var(--bg-subtle)]" />
          <Skeleton className="h-4 w-32 bg-[var(--bg-subtle)]" />
          <Skeleton className="h-8 w-8 rounded bg-[var(--bg-subtle)]" />
        </div>

        <div className="p-4">
          {/* Day headers */}
          <div className="mb-2 grid grid-cols-7 gap-1">
            {Array.from({ length: 7 }).map((_, i) => (
              <div key={i} className="flex justify-center">
                <Skeleton className="h-3 w-6 bg-[var(--bg-subtle)]" />
              </div>
            ))}
          </div>

          {/* Day cells */}
          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: 35 }).map((_, i) => (
              <Skeleton
                key={i}
                className="aspect-square rounded-lg bg-[var(--bg-subtle)]"
              />
            ))}
          </div>
        </div>
      </div>

      {/* Entries list */}
      <div className="overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)]">
        <div className="border-b border-[var(--border-subtle)] px-5 py-3">
          <Skeleton className="h-4 w-24 bg-[var(--bg-subtle)]" />
        </div>
        <div className="divide-y divide-[var(--border-subtle)]">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3 px-5 py-3">
              <Skeleton className="h-8 w-8 rounded-lg bg-[var(--bg-subtle)]" />
              <div className="flex-1">
                <Skeleton className="h-3 w-24 bg-[var(--bg-subtle)]" />
                <Skeleton className="mt-1.5 h-2.5 w-48 bg-[var(--bg-subtle)]" />
              </div>
              <Skeleton className="h-5 w-14 rounded-md bg-[var(--bg-subtle)]" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
