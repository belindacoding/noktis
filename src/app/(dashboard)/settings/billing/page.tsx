export default function BillingPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">
          Billing
        </h1>
        <p className="mt-1 text-[13.5px] text-[var(--text-muted)]">
          Manage your subscription and billing details
        </p>
      </div>

      <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-7">
        <div className="flex h-[300px] items-center justify-center text-[13.5px] text-[var(--text-muted)]">
          Stripe billing portal will be integrated here
        </div>
      </div>
    </div>
  );
}
