import { Skeleton } from "@/components/ui/skeleton";

export default function SettingsAccountsLoading() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <Skeleton className="h-7 w-48 bg-[var(--bg-subtle)]" />
        <Skeleton className="mt-2 h-4 w-64 bg-[var(--bg-subtle)]" />
      </div>

      {/* Account cards */}
      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5"
          >
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <Skeleton className="h-4 w-40 bg-[var(--bg-subtle)]" />
                  <Skeleton className="h-5 w-24 rounded-full bg-[var(--bg-subtle)]" />
                </div>
                <div className="mt-2 flex gap-4">
                  <Skeleton className="h-3 w-20 bg-[var(--bg-subtle)]" />
                  <Skeleton className="h-3 w-16 bg-[var(--bg-subtle)]" />
                  <Skeleton className="h-3 w-28 bg-[var(--bg-subtle)]" />
                </div>
              </div>
              <div className="flex gap-1">
                <Skeleton className="h-8 w-16 rounded-md bg-[var(--bg-subtle)]" />
                <Skeleton className="h-8 w-20 rounded-md bg-[var(--bg-subtle)]" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
