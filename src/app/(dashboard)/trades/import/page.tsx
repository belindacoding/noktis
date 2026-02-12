export default function TradeImportPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">
          Import Trades
        </h1>
        <p className="mt-1 text-[13.5px] text-[var(--text-muted)]">
          Upload a CSV file from MT4, MT5, or cTrader
        </p>
      </div>

      <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-7">
        <div className="flex h-[300px] items-center justify-center rounded-lg border-2 border-dashed border-[var(--border-default)] text-[13.5px] text-[var(--text-muted)]">
          Drag & drop your CSV file here, or click to browse
        </div>
      </div>
    </div>
  );
}
