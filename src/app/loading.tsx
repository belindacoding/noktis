export default function RootLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--bg-base)]">
      <div className="flex flex-col items-center gap-3">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-[var(--border-default)] border-t-[var(--text-primary)]" />
        <p className="text-[13px] text-[var(--text-muted)]">Loading...</p>
      </div>
    </div>
  );
}
