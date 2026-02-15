import { Skeleton } from "@/components/ui/skeleton";

export default function EaSyncLoading() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <Skeleton className="h-7 w-32 bg-[var(--bg-subtle)]" />
        <Skeleton className="mt-2 h-4 w-56 bg-[var(--bg-subtle)]" />
      </div>

      {/* API key card */}
      <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-7">
        <Skeleton className="h-3 w-20 bg-[var(--bg-subtle)]" />
        <div className="mt-4 space-y-4">
          <div className="flex items-center gap-3">
            <Skeleton className="h-9 flex-1 rounded-md bg-[var(--bg-subtle)]" />
            <Skeleton className="h-9 w-20 rounded-md bg-[var(--bg-subtle)]" />
          </div>
          <Skeleton className="h-3 w-64 bg-[var(--bg-subtle)]" />
        </div>
      </div>

      {/* Instructions card */}
      <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-7">
        <Skeleton className="h-3 w-32 bg-[var(--bg-subtle)]" />
        <div className="mt-4 space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-4 w-full bg-[var(--bg-subtle)]" />
          ))}
        </div>
      </div>
    </div>
  );
}
