export default function AICoachLoading() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="h-7 w-32 animate-pulse rounded-lg bg-[var(--bg-subtle)]" />
          <div className="mt-2 h-4 w-64 animate-pulse rounded bg-[var(--bg-subtle)]" />
        </div>
        <div className="h-9 w-40 animate-pulse rounded-lg bg-[var(--bg-subtle)]" />
      </div>

      <div className="flex gap-2">
        <div className="h-9 w-48 animate-pulse rounded-lg bg-[var(--bg-subtle)]" />
        <div className="h-9 w-36 animate-pulse rounded-lg bg-[var(--bg-subtle)]" />
      </div>

      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4"
          >
            <div className="flex items-start gap-3">
              <div className="size-8 shrink-0 animate-pulse rounded-lg bg-[var(--bg-subtle)]" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-3/4 animate-pulse rounded bg-[var(--bg-subtle)]" />
                <div className="h-3 w-full animate-pulse rounded bg-[var(--bg-subtle)]" />
                <div className="h-3 w-2/3 animate-pulse rounded bg-[var(--bg-subtle)]" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
