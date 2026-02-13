import { cn } from "@/lib/utils";
import { ShieldCheck, AlertTriangle, ShieldX } from "lucide-react";
import type { ComplianceStatus } from "@/lib/utils/prop-firm-rules";

interface ComplianceStatusBadgeProps {
  compliance: ComplianceStatus;
  size?: "sm" | "md";
}

type StatusLevel = "compliant" | "at_risk" | "breached";

function getStatusLevel(compliance: ComplianceStatus): StatusLevel {
  if (!compliance.isCompliant) return "breached";
  if (compliance.alerts.some((a) => a.severity === "warning" || a.severity === "critical")) {
    return "at_risk";
  }
  return "compliant";
}

const STATUS_CONFIG: Record<
  StatusLevel,
  {
    label: string;
    icon: typeof ShieldCheck;
    bgClass: string;
    textClass: string;
    borderClass: string;
  }
> = {
  compliant: {
    label: "Compliant",
    icon: ShieldCheck,
    bgClass: "bg-[var(--color-profit-bg)]",
    textClass: "text-[var(--color-profit)]",
    borderClass: "border-[var(--color-profit-border)]",
  },
  at_risk: {
    label: "At Risk",
    icon: AlertTriangle,
    bgClass: "bg-[var(--color-warning-bg)]",
    textClass: "text-[var(--color-warning)]",
    borderClass: "border-[var(--color-warning-border)]",
  },
  breached: {
    label: "Breached",
    icon: ShieldX,
    bgClass: "bg-[var(--color-loss-bg)]",
    textClass: "text-[var(--color-loss)]",
    borderClass: "border-[var(--color-loss-border)]",
  },
};

export function ComplianceStatusBadge({
  compliance,
  size = "md",
}: ComplianceStatusBadgeProps) {
  const level = getStatusLevel(compliance);
  const config = STATUS_CONFIG[level];
  const Icon = config.icon;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border font-semibold",
        config.bgClass,
        config.textClass,
        config.borderClass,
        level === "breached" && "animate-pulse",
        size === "sm" && "px-2 py-0.5 text-[10px]",
        size === "md" && "px-3 py-1 text-[11px]"
      )}
    >
      <Icon className={cn(size === "sm" ? "h-3 w-3" : "h-3.5 w-3.5")} />
      {config.label}
    </span>
  );
}
