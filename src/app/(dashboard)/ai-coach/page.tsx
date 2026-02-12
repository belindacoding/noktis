export default function AICoachPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">
          AI Coach
        </h1>
        <p className="mt-1 text-[13.5px] text-[var(--text-muted)]">
          AI-powered insights about your trading patterns
        </p>
      </div>

      <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-7">
        <div className="flex h-[400px] items-center justify-center text-[13.5px] text-[var(--text-muted)]">
          AI insights will appear here once you have enough trade data
        </div>
      </div>
    </div>
  );
}
