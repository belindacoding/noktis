import { EaSyncPanel } from "@/components/settings/ea-sync-panel";

export default function EaSyncPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">
          EA Trade Sync
        </h1>
        <p className="mt-1 text-[13.5px] text-[var(--text-muted)]">
          Automatically sync trades from MetaTrader to ForexEdge
        </p>
      </div>

      <EaSyncPanel />
    </div>
  );
}
