import { Skeleton } from "@/components/ui/skeleton";

export default function BillingLoading() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <Skeleton className="h-7 w-32 bg-[var(--bg-subtle)]" />
        <Skeleton className="mt-2 h-4 w-56 bg-[var(--bg-subtle)]" />
      </div>

      {/* Current plan card */}
      <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-7">
        <Skeleton className="h-3 w-20 bg-[var(--bg-subtle)]" />
        <div className="mt-4 flex items-center justify-between">
          <div>
            <Skeleton className="h-6 w-24 bg-[var(--bg-subtle)]" />
            <Skeleton className="mt-1.5 h-3 w-40 bg-[var(--bg-subtle)]" />
          </div>
          <Skeleton className="h-8 w-28 rounded-lg bg-[var(--bg-subtle)]" />
        </div>
      </div>

      {/* Usage / invoices card */}
      <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-7">
        <Skeleton className="h-3 w-28 bg-[var(--bg-subtle)]" />
        <div className="mt-4 space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex items-center justify-between">
              <Skeleton className="h-4 w-32 bg-[var(--bg-subtle)]" />
              <Skeleton className="h-4 w-16 bg-[var(--bg-subtle)]" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
