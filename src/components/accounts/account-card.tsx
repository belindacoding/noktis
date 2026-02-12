import Link from "next/link";
import { cn } from "@/lib/utils";
import { toNum } from "@/lib/utils/analytics";

interface AccountCardProps {
  account: {
    id: string;
    name: string;
    accountType: string;
    broker: string | null;
    platform: string | null;
    initialBalance: string;
    currentBalance: string | null;
    currency: string;
    propFirm: string | null;
    propPhase: string | null;
  };
  tradeCount: number;
}

const TYPE_CONFIG: Record<
  string,
  { label: string; color: string; bgColor: string; borderColor: string }
> = {
  prop_challenge: {
    label: "Prop Challenge",
    color: "var(--color-warning)",
    bgColor: "var(--color-warning-bg)",
    borderColor: "var(--color-warning-border)",
  },
  prop_funded: {
    label: "Prop Funded",
    color: "var(--color-profit)",
    bgColor: "var(--color-profit-bg)",
    borderColor: "var(--color-profit-border)",
  },
  personal: {
    label: "Personal",
    color: "var(--brand-primary)",
    bgColor: "var(--brand-light)",
    borderColor: "var(--brand-border)",
  },
  demo: {
    label: "Demo",
    color: "var(--color-info)",
    bgColor: "var(--color-info-bg)",
    borderColor: "var(--color-info-border)",
  },
};

export function AccountCard({ account, tradeCount }: AccountCardProps) {
  const typeConfig = TYPE_CONFIG[account.accountType] || TYPE_CONFIG.personal;
  const balance = toNum(account.currentBalance ?? account.initialBalance);

  return (
    <Link href={`/accounts/${account.id}`}>
      <div className="group relative flex flex-col overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] transition-all duration-200 hover:border-[var(--brand-border)] hover:shadow-[0_2px_12px_-4px_rgba(0,0,0,0.06)]">
        {/* Accent top line */}
        <div
          className="h-[2px] w-full"
          style={{ backgroundColor: typeConfig.color }}
        />

        <div className="flex flex-1 flex-col p-5">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">
                {account.name}
              </h3>
              {account.broker && (
                <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                  {account.broker}
                  {account.platform && ` · ${account.platform.toUpperCase()}`}
                </p>
              )}
            </div>
            <span
              className="rounded-full border px-2 py-0.5 text-[10px] font-medium"
              style={{
                color: typeConfig.color,
                backgroundColor: typeConfig.bgColor,
                borderColor: typeConfig.borderColor,
              }}
            >
              {typeConfig.label}
            </span>
          </div>

          <div className="mt-4 flex items-baseline gap-1">
            <span className="text-[22px] font-extrabold tabular-nums tracking-tight text-[var(--text-primary)]">
              {account.currency === "USD" ? "$" : ""}
              {balance.toLocaleString("en-US", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </span>
            {account.currency !== "USD" && (
              <span className="text-[11px] text-[var(--text-muted)]">
                {account.currency}
              </span>
            )}
          </div>

          <div className="mt-3 flex items-center gap-3 border-t border-[var(--border-subtle)] pt-3">
            <span className="text-[11px] text-[var(--text-muted)]">
              <span className="font-medium tabular-nums text-[var(--text-secondary)]">
                {tradeCount}
              </span>{" "}
              trades
            </span>

            {account.propFirm && (
              <span
                className={cn(
                  "rounded-md border px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider",
                )}
                style={{
                  color: typeConfig.color,
                  borderColor: typeConfig.borderColor,
                  backgroundColor: typeConfig.bgColor,
                }}
              >
                {account.propFirm}
                {account.propPhase && ` · ${account.propPhase}`}
              </span>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}
