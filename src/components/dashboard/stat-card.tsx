import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

interface StatCardProps {
  title: string;
  value: string;
  change?: string;
  changeType?: "positive" | "negative" | "neutral";
  icon?: LucideIcon;
  accent?: string;
  detail?: React.ReactNode;
}

export function StatCard({
  title,
  value,
  change,
  changeType = "neutral",
  icon: Icon,
  accent,
  detail,
}: StatCardProps) {
  const accentColor = accent || "var(--border-default)";

  return (
    <div className="group relative flex flex-col overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] transition-all duration-200 hover:border-[var(--brand-border)] hover:shadow-[0_2px_12px_-4px_rgba(0,0,0,0.06)]">
      {/* Accent top line */}
      <div className="h-[2px] w-full" style={{ backgroundColor: accentColor }} />

      <div className="flex flex-1 flex-col px-5 pb-4 pt-4">
        <div className="flex items-center justify-between">
          <p className="text-[12px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            {title}
          </p>
          {Icon && (
            <div
              className="flex h-8 w-8 items-center justify-center rounded-lg transition-colors duration-150"
              style={{ backgroundColor: `${accentColor}12` }}
            >
              <Icon
                className="h-4 w-4"
                style={{ color: accentColor }}
              />
            </div>
          )}
        </div>

        <p className="mt-2 text-lg sm:text-[22px] font-extrabold tracking-tight text-[var(--text-primary)]">
          {value}
        </p>

        {change && (
          <p
            className={cn(
              "mt-1 text-[12px] font-medium",
              changeType === "positive" && "text-[var(--color-profit)]",
              changeType === "negative" && "text-[var(--color-loss)]",
              changeType === "neutral" && "text-[var(--text-muted)]"
            )}
          >
            {changeType === "positive" && "↑ "}
            {changeType === "negative" && "↓ "}
            {change}
          </p>
        )}
      </div>

      {/* Optional detail footer (sparkline, mini chart, etc.) */}
      {detail && (
        <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-5 py-2.5">
          {detail}
        </div>
      )}
    </div>
  );
}
