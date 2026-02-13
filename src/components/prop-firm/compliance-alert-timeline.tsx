import { cn } from "@/lib/utils";
import { ShieldCheck } from "lucide-react";
import type { ComplianceAlert } from "@/lib/utils/prop-firm-rules";

interface ComplianceAlertTimelineProps {
  alerts: ComplianceAlert[];
}

const SEVERITY_DOT: Record<string, string> = {
  info: "bg-[var(--color-profit)]",
  warning: "bg-[var(--color-warning)]",
  critical: "bg-[var(--color-loss)]",
};

const TYPE_LABELS: Record<string, string> = {
  daily_loss: "Daily Loss",
  total_loss: "Total Loss",
  profit_target: "Profit Target",
  time_limit: "Time Limit",
  lot_size: "Lot Size",
};

export function ComplianceAlertTimeline({
  alerts,
}: ComplianceAlertTimelineProps) {
  if (alerts.length === 0) {
    return (
      <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5">
        <p className="mb-4 text-[10px] font-semibold uppercase tracking-widest text-[var(--text-faint)]">
          Alerts
        </p>
        <div className="flex flex-col items-center justify-center py-6 text-center">
          <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-full bg-[var(--color-profit-bg)]">
            <ShieldCheck className="h-4.5 w-4.5 text-[var(--color-profit)]" />
          </div>
          <p className="text-[13px] font-medium text-[var(--color-profit)]">
            All Clear
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
            No compliance alerts
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5">
      <p className="mb-4 text-[10px] font-semibold uppercase tracking-widest text-[var(--text-faint)]">
        Alerts
      </p>
      <div className="space-y-2">
        {alerts.map((alert, i) => (
          <div
            key={`${alert.type}-${i}`}
            className="flex items-start gap-3 rounded-lg p-2 transition-colors hover:bg-[var(--bg-card-hover)]"
          >
            <div className="mt-1.5 flex-shrink-0">
              <div
                className={cn(
                  "h-2 w-2 rounded-full",
                  SEVERITY_DOT[alert.severity]
                )}
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[12.5px] text-[var(--text-primary)]">
                {alert.message}
              </p>
            </div>
            <span
              className={cn(
                "flex-shrink-0 rounded-sm px-1.5 py-0.5 text-[9px] font-semibold uppercase",
                alert.severity === "critical"
                  ? "bg-[var(--color-loss-bg)] text-[var(--color-loss)]"
                  : alert.severity === "warning"
                    ? "bg-[var(--color-warning-bg)] text-[var(--color-warning)]"
                    : "bg-[var(--color-info-bg)] text-[var(--color-info)]"
              )}
            >
              {TYPE_LABELS[alert.type] ?? alert.type}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
