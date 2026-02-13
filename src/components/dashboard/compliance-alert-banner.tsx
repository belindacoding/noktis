"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { AlertTriangle, ShieldX, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface Alert {
  id: string;
  severity: string;
  content: string;
  account: { id: string; name: string } | null;
  createdAt: Date;
}

interface ComplianceAlertBannerProps {
  alerts: Alert[];
}

export function ComplianceAlertBanner({ alerts: initialAlerts }: ComplianceAlertBannerProps) {
  const [alerts, setAlerts] = useState(initialAlerts);
  const [isPending, startTransition] = useTransition();

  if (alerts.length === 0) return null;

  const visible = alerts.slice(0, 3);
  const hasMore = alerts.length > 3;

  function handleDismiss(alertId: string) {
    startTransition(async () => {
      try {
        const res = await fetch(`/api/alerts/${alertId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ isDismissed: true }),
        });
        if (res.ok) {
          setAlerts((prev) => prev.filter((a) => a.id !== alertId));
        }
      } catch {
        // Silently fail — alert remains visible
      }
    });
  }

  return (
    <div className="space-y-2">
      {visible.map((alert) => {
        const isCritical = alert.severity === "critical";
        return (
          <div
            key={alert.id}
            className={cn(
              "relative flex items-start gap-3 rounded-xl border px-4 py-3 transition-all",
              isCritical
                ? "border-[var(--color-loss-border)] bg-[var(--color-loss-bg)]"
                : "border-[var(--color-warning-border)] bg-[var(--color-warning-bg)]"
            )}
          >
            {/* Severity accent line */}
            <div
              className="absolute left-0 top-0 bottom-0 w-[3px] rounded-l-xl"
              style={{
                backgroundColor: isCritical
                  ? "var(--color-loss)"
                  : "var(--color-warning)",
              }}
            />

            {/* Icon */}
            <div className="mt-0.5 shrink-0">
              {isCritical ? (
                <ShieldX
                  className="h-4 w-4"
                  style={{ color: "var(--color-loss)" }}
                />
              ) : (
                <AlertTriangle
                  className="h-4 w-4"
                  style={{ color: "var(--color-warning)" }}
                />
              )}
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0">
              <p className="text-[12.5px] font-medium text-[var(--text-primary)]">
                {alert.content}
              </p>
              {alert.account && (
                <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                  {alert.account.name}
                </p>
              )}
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2 shrink-0">
              <Link
                href={`/prop-firm${alert.account ? `?accountId=${alert.account.id}` : ""}`}
                className="text-[11px] font-medium text-[var(--brand-primary)] hover:underline"
              >
                View
              </Link>
              <button
                onClick={() => handleDismiss(alert.id)}
                disabled={isPending}
                className="cursor-pointer rounded-md p-1 text-[var(--text-faint)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-secondary)] disabled:opacity-50"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        );
      })}

      {hasMore && (
        <Link
          href="/prop-firm"
          className="inline-block text-[11px] font-medium text-[var(--brand-primary)] hover:underline"
        >
          View all {alerts.length} alerts
        </Link>
      )}
    </div>
  );
}
