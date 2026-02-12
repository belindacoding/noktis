import { toNum } from "@/lib/utils/analytics";

interface PropRulesCardProps {
  account: {
    propFirm: string | null;
    propPhase: string | null;
    maxDailyLossPct: string | null;
    maxDailyLossAmount: string | null;
    maxTotalLossPct: string | null;
    maxTotalLossAmount: string | null;
    profitTargetPct: string | null;
    profitTargetAmount: string | null;
    minTradingDays: number | null;
    maxTradingDays: number | null;
    challengeStartDate: string | null;
    challengeEndDate: string | null;
    allowWeekendHolding: boolean | null;
    allowNewsTrading: boolean | null;
    maxLotSize: string | null;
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

export function PropRulesCard({ account }: PropRulesCardProps) {
  const hasPropData = account.propFirm || account.maxDailyLossPct;
  if (!hasPropData) return null;

  return (
    <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5">
      <p className="mb-4 text-[10px] font-semibold uppercase tracking-widest text-[var(--text-faint)]">
        Prop Firm Rules
      </p>
      <div className="space-y-0.5">
        {account.propFirm && <Row label="Firm" value={account.propFirm} />}
        {account.propPhase && (
          <Row
            label="Phase"
            value={account.propPhase.charAt(0).toUpperCase() + account.propPhase.slice(1)}
          />
        )}
        {account.maxDailyLossPct && (
          <Row
            label="Max Daily Loss"
            value={
              <span className="text-[var(--color-loss)]">
                {toNum(account.maxDailyLossPct)}%
                {account.maxDailyLossAmount &&
                  ` ($${toNum(account.maxDailyLossAmount).toLocaleString("en-US", { minimumFractionDigits: 0 })})`}
              </span>
            }
          />
        )}
        {account.maxTotalLossPct && (
          <Row
            label="Max Total Loss"
            value={
              <span className="text-[var(--color-loss)]">
                {toNum(account.maxTotalLossPct)}%
                {account.maxTotalLossAmount &&
                  ` ($${toNum(account.maxTotalLossAmount).toLocaleString("en-US", { minimumFractionDigits: 0 })})`}
              </span>
            }
          />
        )}
        {account.profitTargetPct && (
          <Row
            label="Profit Target"
            value={
              <span className="text-[var(--color-profit)]">
                {toNum(account.profitTargetPct)}%
                {account.profitTargetAmount &&
                  ` ($${toNum(account.profitTargetAmount).toLocaleString("en-US", { minimumFractionDigits: 0 })})`}
              </span>
            }
          />
        )}
        {account.minTradingDays != null && (
          <Row label="Min Trading Days" value={account.minTradingDays} />
        )}
        {account.maxTradingDays != null && (
          <Row label="Max Trading Days" value={account.maxTradingDays} />
        )}
        {account.challengeStartDate && (
          <Row label="Start Date" value={account.challengeStartDate} />
        )}
        {account.challengeEndDate && (
          <Row label="End Date" value={account.challengeEndDate} />
        )}
        {account.allowWeekendHolding != null && (
          <Row
            label="Weekend Holding"
            value={account.allowWeekendHolding ? "Allowed" : "Not Allowed"}
          />
        )}
        {account.allowNewsTrading != null && (
          <Row
            label="News Trading"
            value={account.allowNewsTrading ? "Allowed" : "Not Allowed"}
          />
        )}
        {account.maxLotSize && (
          <Row label="Max Lot Size" value={toNum(account.maxLotSize).toFixed(2)} />
        )}
      </div>
    </div>
  );
}
