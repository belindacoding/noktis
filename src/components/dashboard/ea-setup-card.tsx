"use client";

import Link from "next/link";
import { Cable, Download, Key, BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";

const STEPS = [
  {
    icon: Key,
    title: "Generate API Key",
    description: "Create a key in EA Sync settings to authenticate your MT4/MT5.",
  },
  {
    icon: Download,
    title: "Download EA",
    description: "Install the Noktis EA on your MetaTrader platform.",
  },
  {
    icon: BarChart3,
    title: "Attach to Chart",
    description: "Drop the EA on any chart — trades sync automatically.",
  },
];

export function EaSetupCard() {
  return (
    <div className="overflow-hidden rounded-xl border border-[var(--brand-border)] bg-[var(--bg-card)]">
      <div className="border-b border-[var(--border-subtle)] px-5 py-3">
        <div className="flex items-center gap-2">
          <Cable className="h-4 w-4 text-[var(--brand-primary)]" />
          <h2 className="text-[13px] font-semibold text-[var(--text-primary)]">
            Connect Your Trading Platform
          </h2>
        </div>
      </div>

      <div className="p-5 space-y-5">
        <p className="text-[12.5px] leading-relaxed text-[var(--text-secondary)]">
          Sync trades automatically from MetaTrader using the Noktis EA.
          Your trades, analytics, and compliance tracking will update in real time.
        </p>

        {/* Steps */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {STEPS.map((step, i) => (
            <div
              key={step.title}
              className="flex items-start gap-3 rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)] p-3"
            >
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[var(--brand-light)]">
                <span className="text-[11px] font-bold text-[var(--brand-primary)]">
                  {i + 1}
                </span>
              </div>
              <div className="min-w-0">
                <p className="text-[12px] font-semibold text-[var(--text-primary)]">
                  {step.title}
                </p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--text-muted)]">
                  {step.description}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Download buttons + link */}
        <div className="flex flex-wrap items-center gap-3">
          <a href="/ea/Noktis_Sync_MT4.mq4" download>
            <Button
              size="sm"
              variant="outline"
              className="gap-2 border-[var(--brand-border)] text-[var(--brand-primary)] hover:bg-[var(--brand-light)]"
            >
              <Download className="h-3.5 w-3.5" />
              MT4 EA
            </Button>
          </a>
          <a href="/ea/Noktis_Sync_MT5.mq5" download>
            <Button
              size="sm"
              variant="outline"
              className="gap-2 border-[var(--brand-border)] text-[var(--brand-primary)] hover:bg-[var(--brand-light)]"
            >
              <Download className="h-3.5 w-3.5" />
              MT5 EA
            </Button>
          </a>
          <Link
            href="/settings/ea-sync"
            className="text-[12px] font-medium text-[var(--brand-primary)] transition-colors hover:text-[var(--brand-primary-hover)]"
          >
            Full setup guide &rarr;
          </Link>
        </div>
      </div>
    </div>
  );
}
