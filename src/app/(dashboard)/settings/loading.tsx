import { Skeleton } from "@/components/ui/skeleton";

export default function SettingsLoading() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <Skeleton className="h-7 w-32 bg-[var(--bg-subtle)]" />
        <Skeleton className="mt-2 h-4 w-56 bg-[var(--bg-subtle)]" />
      </div>

      {/* Profile */}
      <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-7">
        <Skeleton className="h-3 w-16 bg-[var(--bg-subtle)]" />
        <div className="mt-4 flex items-center gap-4">
          <Skeleton className="h-10 w-10 rounded-full bg-[var(--bg-subtle)]" />
          <div>
            <Skeleton className="h-4 w-32 bg-[var(--bg-subtle)]" />
            <Skeleton className="mt-1.5 h-3 w-48 bg-[var(--bg-subtle)]" />
          </div>
        </div>
      </div>

      {/* Preferences */}
      <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-7">
        <Skeleton className="h-3 w-24 bg-[var(--bg-subtle)]" />
        <div className="mt-4 grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <Skeleton className="h-3 w-16 bg-[var(--bg-subtle)]" />
            <Skeleton className="h-9 w-full rounded-md bg-[var(--bg-subtle)]" />
          </div>
          <div className="space-y-2">
            <Skeleton className="h-3 w-24 bg-[var(--bg-subtle)]" />
            <Skeleton className="h-9 w-full rounded-md bg-[var(--bg-subtle)]" />
          </div>
        </div>
      </div>

      {/* Danger Zone */}
      <div className="rounded-xl border border-red-500/20 bg-[var(--bg-card)] p-7">
        <Skeleton className="h-3 w-24 bg-[var(--bg-subtle)]" />
        <div className="mt-4 flex items-center justify-between">
          <div>
            <Skeleton className="h-4 w-28 bg-[var(--bg-subtle)]" />
            <Skeleton className="mt-1 h-3 w-64 bg-[var(--bg-subtle)]" />
          </div>
          <Skeleton className="h-8 w-32 rounded-lg bg-[var(--bg-subtle)]" />
        </div>
      </div>
    </div>
  );
}
