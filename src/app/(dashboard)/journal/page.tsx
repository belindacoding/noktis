export default function JournalPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">
          Trading Journal
        </h1>
        <p className="mt-1 text-[13.5px] text-[var(--text-muted)]">
          Daily reflections and trading plans
        </p>
      </div>

      <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-7">
        <div className="flex h-[400px] items-center justify-center text-[13.5px] text-[var(--text-muted)]">
          Start journaling to track your mindset and improve discipline
        </div>
      </div>
    </div>
  );
}
