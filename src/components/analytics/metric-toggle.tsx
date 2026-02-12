"use client";

export type MetricKey = "pnl" | "winRate" | "pips" | "tradeCount";

interface MetricToggleProps {
  value: MetricKey;
  onChange: (value: MetricKey) => void;
}

const OPTIONS: { key: MetricKey; label: string }[] = [
  { key: "pnl", label: "PnL" },
  { key: "winRate", label: "Win Rate" },
  { key: "pips", label: "Pips" },
  { key: "tradeCount", label: "Trades" },
];

export function MetricToggle({ value, onChange }: MetricToggleProps) {
  return (
    <div className="flex items-center gap-1">
      {OPTIONS.map((opt) => (
        <button
          key={opt.key}
          onClick={() => onChange(opt.key)}
          className={`cursor-pointer rounded-md px-2 py-0.5 text-[10px] font-medium transition-colors duration-150 ${
            value === opt.key
              ? "bg-[var(--brand-light)] text-[var(--brand-primary)]"
              : "text-[var(--text-faint)] hover:text-[var(--text-secondary)]"
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
