"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Check, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

const TIERS = [
  {
    name: "Free",
    slug: null,
    price: "$0",
    period: "forever",
    description: "Get started with basic tracking",
    features: [
      "50 trades/month",
      "1 trading account",
      "Basic analytics",
      "Manual trade entry",
      "EA auto-sync (1 account)",
    ],
    cta: "Start Free",
    highlighted: false,
    accent: "var(--border-default)",
  },
  {
    name: "Starter",
    slug: "starter" as const,
    price: "$14",
    period: "/mo",
    description: "For traders getting serious",
    features: [
      "500 trades/month",
      "3 trading accounts",
      "Session analytics",
      "Pair breakdown",
      "Calendar heatmap",
      "EA auto-sync (MT4/MT5)",
    ],
    cta: "Start Starter",
    highlighted: false,
    accent: "var(--session-london)",
  },
  {
    name: "Pro",
    slug: "pro" as const,
    price: "$29",
    period: "/mo",
    description: "Full suite for prop firm traders",
    features: [
      "Unlimited trades",
      "10 trading accounts",
      "Full analytics suite",
      "Prop firm compliance",
      "AI insights (5/week)",
      "AI chat coach",
      "Email alerts",
      "EA auto-sync + CSV import",
    ],
    cta: "Start Pro",
    highlighted: true,
    accent: "var(--brand-primary)",
  },
  {
    name: "Elite",
    slug: "elite" as const,
    price: "$49",
    period: "/mo",
    description: "Unlimited AI for serious traders",
    features: [
      "Everything in Pro",
      "Unlimited accounts",
      "Unlimited AI insights",
      "Priority AI analysis",
      "Weekly AI reports",
      "Pattern detection",
      "Priority support",
      "API access",
    ],
    cta: "Start Elite",
    highlighted: false,
    accent: "var(--session-newyork)",
  },
];

export function PricingTable() {
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);

  async function handleCheckout(plan: string) {
    setLoadingPlan(plan);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan }),
      });
      const json = await res.json();
      if (json.data?.url) {
        window.location.href = json.data.url;
      }
    } catch {
      setLoadingPlan(null);
    }
  }

  return (
    <section className="px-4 py-24 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="max-w-xl">
          <p className="text-[12px] font-semibold uppercase tracking-widest text-[var(--brand-primary)]">
            Pricing
          </p>
          <h2 className="mt-3 text-[clamp(1.5rem,3vw,2.25rem)] font-bold tracking-tight text-[var(--text-primary)]">
            Transparent pricing, cancel anytime
          </h2>
          <p className="mt-3 text-[14.5px] leading-relaxed text-[var(--text-secondary)]">
            Start free. Upgrade when your trading demands it.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {TIERS.map((tier) => (
            <div
              key={tier.name}
              className={cn(
                "relative flex flex-col overflow-hidden rounded-xl border transition-all duration-200",
                tier.highlighted
                  ? "border-[var(--brand-primary)] shadow-[0_4px_24px_-8px_rgba(0,0,0,0.08)]"
                  : "border-[var(--border-default)] hover:border-[var(--brand-border)]"
              )}
            >
              {/* Accent top line */}
              <div className="h-[2px] w-full" style={{ backgroundColor: tier.accent }} />

              {tier.highlighted && (
                <div className="bg-[var(--brand-primary)] px-3 py-1 text-center text-[10px] font-semibold uppercase tracking-wider text-white">
                  Most Popular
                </div>
              )}

              <div className="flex flex-1 flex-col bg-[var(--bg-card)] p-6">
                <div>
                  <h3 className="text-[13px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    {tier.name}
                  </h3>
                  <div className="mt-2 flex items-baseline gap-1">
                    <span className="text-3xl font-extrabold text-[var(--text-primary)]">
                      {tier.price}
                    </span>
                    <span className="text-[13px] text-[var(--text-faint)]">
                      {tier.period}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[12.5px] text-[var(--text-muted)]">
                    {tier.description}
                  </p>
                </div>

                <div className="my-5 h-px bg-[var(--border-subtle)]" />

                <ul className="flex-1 space-y-2.5">
                  {tier.features.map((feature) => (
                    <li
                      key={feature}
                      className="flex items-start gap-2 text-[12.5px] text-[var(--text-secondary)]"
                    >
                      <Check
                        className="mt-0.5 h-3.5 w-3.5 shrink-0"
                        style={{ color: tier.accent }}
                      />
                      {feature}
                    </li>
                  ))}
                </ul>

                {tier.slug ? (
                  <Button
                    onClick={() => handleCheckout(tier.slug!)}
                    disabled={loadingPlan === tier.slug}
                    className={cn(
                      "mt-6 w-full cursor-pointer rounded-lg text-[13px] font-semibold transition-all duration-200",
                      tier.highlighted
                        ? "bg-[var(--brand-primary)] text-white shadow-[0_2px_8px_-2px_rgba(138,109,27,0.25)] hover:bg-[var(--brand-primary-hover)]"
                        : "border border-[var(--border-default)] bg-[var(--bg-card)] text-[var(--text-primary)] hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"
                    )}
                    variant={tier.highlighted ? "default" : "outline"}
                  >
                    {loadingPlan === tier.slug ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Loading…
                      </>
                    ) : (
                      tier.cta
                    )}
                  </Button>
                ) : (
                  <Link href="/sign-up" className="mt-6">
                    <Button
                      className={cn(
                        "w-full cursor-pointer rounded-lg text-[13px] font-semibold transition-all duration-200",
                        "border border-[var(--border-default)] bg-[var(--bg-card)] text-[var(--text-primary)] hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"
                      )}
                      variant="outline"
                    >
                      {tier.cta}
                    </Button>
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
