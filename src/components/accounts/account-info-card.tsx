import { toNum } from "@/lib/utils/analytics";

interface AccountInfoCardProps {
  account: {
    accountNumber: string | null;
    platform: string | null;
    broker: string | null;
    currency: string;
    leverage: string | null;
    initialBalance: string;
    currentBalance: string | null;
    createdAt: Date;
  };
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between py-1.5">
      <span className="text-[12px] text-[var(--text-muted)]">{label}</span>
      <span className="text-[12.5px] font-medium text-[var(--text-primary)]">
        {value}
      </span>
    </div>
  );
}

export function AccountInfoCard({ account }: AccountInfoCardProps) {
  const initial = toNum(account.initialBalance);
  const current = toNum(account.currentBalance ?? account.initialBalance);

  return (
    <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5">
      <p className="mb-4 text-[10px] font-semibold uppercase tracking-widest text-[var(--text-faint)]">
        Account Info
      </p>
      <div className="space-y-0.5">
        {account.accountNumber && (
          <Row label="Account Number" value={account.accountNumber} />
        )}
        {account.platform && (
          <Row label="Platform" value={account.platform.toUpperCase()} />
        )}
        {account.broker && <Row label="Broker" value={account.broker} />}
        <Row label="Currency" value={account.currency} />
        {account.leverage && <Row label="Leverage" value={account.leverage} />}
        <Row
          label="Initial Balance"
          value={`$${initial.toLocaleString("en-US", { minimumFractionDigits: 2 })}`}
        />
        <Row
          label="Current Balance"
          value={`$${current.toLocaleString("en-US", { minimumFractionDigits: 2 })}`}
        />
        <Row
          label="Created"
          value={new Date(account.createdAt).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          })}
        />
      </div>
    </div>
  );
}
