export default function AIChatLoading() {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="size-8 animate-pulse rounded-lg bg-[var(--bg-subtle)]" />
        <div>
          <div className="h-6 w-48 animate-pulse rounded-lg bg-[var(--bg-subtle)]" />
          <div className="mt-1.5 h-3.5 w-64 animate-pulse rounded bg-[var(--bg-subtle)]" />
        </div>
      </div>

      <div className="flex h-[calc(100vh-12rem)] animate-pulse rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)]" />
    </div>
  );
}
