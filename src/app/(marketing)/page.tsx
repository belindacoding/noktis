import { Hero } from "@/components/marketing/hero";
import { Features } from "@/components/marketing/features";
import { PricingTable } from "@/components/marketing/pricing-table";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";

function TickerBar() {
  const pairs = [
    { symbol: "EUR/USD", change: "+12.4 pips", positive: true },
    { symbol: "GBP/JPY", change: "-8.2 pips", positive: false },
    { symbol: "USD/CHF", change: "+5.7 pips", positive: true },
    { symbol: "AUD/USD", change: "+3.1 pips", positive: true },
    { symbol: "EUR/GBP", change: "-2.9 pips", positive: false },
    { symbol: "NZD/USD", change: "+7.8 pips", positive: true },
    { symbol: "USD/CAD", change: "-4.5 pips", positive: false },
    { symbol: "GBP/USD", change: "+15.2 pips", positive: true },
  ];

  const doubled = [...pairs, ...pairs];

  return (
    <div className="overflow-hidden border-y border-[var(--border-default)] bg-[var(--bg-card)]">
      <div className="animate-ticker flex items-center gap-8 whitespace-nowrap py-2.5 pr-8">
        {doubled.map((pair, i) => (
          <div key={i} className="flex items-center gap-2">
            <span className="text-[11.5px] font-semibold text-[var(--text-primary)]">
              {pair.symbol}
            </span>
            <span
              className="text-[11px] font-medium"
              style={{
                color: pair.positive ? "var(--color-profit)" : "var(--color-loss)",
              }}
            >
              {pair.change}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function ProblemSection() {
  const problems = [
    {
      label: "TraderSync",
      issue: "Built for stocks. No session analytics, no pip calculations.",
    },
    {
      label: "Edgewonk",
      issue: "Desktop-only. No prop firm compliance tracking.",
    },
    {
      label: "Spreadsheets",
      issue: "Manual logging for every trade. Error-prone, no pattern detection.",
    },
  ];

  return (
    <section className="px-4 py-20 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="grid gap-12 lg:grid-cols-[1fr,1.2fr] lg:items-center">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-widest text-[var(--color-loss)]">
              The problem
            </p>
            <h2 className="mt-3 text-[clamp(1.5rem,3vw,2rem)] font-bold tracking-tight text-[var(--text-primary)]">
              You&apos;re using tools that don&apos;t speak forex
            </h2>
            <p className="mt-3 text-[14.5px] leading-relaxed text-[var(--text-secondary)]">
              Generic trading journals treat forex like stocks. They don&apos;t understand sessions, pips, lot sizes, or the unique pressure of prop firm challenges.
            </p>
          </div>

          <div className="space-y-3">
            {problems.map((p) => (
              <div
                key={p.label}
                className="flex items-start gap-4 rounded-lg border border-[var(--color-loss-border)] bg-[var(--color-loss-bg)] px-5 py-4"
              >
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--color-loss)] text-[10px] font-bold text-white">
                  &#10005;
                </span>
                <div>
                  <p className="text-[13px] font-semibold text-[var(--text-primary)]">
                    {p.label}
                  </p>
                  <p className="mt-0.5 text-[12.5px] text-[var(--text-secondary)]">
                    {p.issue}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export default function LandingPage() {
  return (
    <>
      <Hero />
      <TickerBar />
      <ProblemSection />
      <div id="features">
        <Features />
      </div>
      <PricingTable />

      {/* Final CTA */}
      <section className="relative px-4 pb-24 pt-8 sm:px-6 lg:px-8">
        <div className="relative mx-auto max-w-2xl overflow-hidden rounded-xl border border-[var(--brand-border)] bg-[var(--bg-card)] p-10 text-center">
          <div className="pointer-events-none absolute inset-0 bg-dot-pattern opacity-30" />
          <div className="relative">
            <p className="text-[12px] font-semibold uppercase tracking-widest text-[var(--brand-primary)]">
              Ready?
            </p>
            <h2 className="mt-3 text-2xl font-bold text-[var(--text-primary)]">
              Find your edge with data, not gut feeling
            </h2>
            <p className="mt-3 text-[14px] text-[var(--text-secondary)]">
              Install the EA, connect your account, and let ForexEdge do the rest. Join 2,400+ forex traders who track, analyze, and improve automatically.
            </p>
            <Link href="/sign-up" className="mt-6 inline-block">
              <Button className="h-11 cursor-pointer gap-2 rounded-lg bg-[var(--brand-primary)] px-8 text-[14px] font-semibold text-white shadow-[0_2px_8px_-2px_rgba(138,109,27,0.25)] transition-all duration-200 hover:bg-[var(--brand-primary-hover)] hover:shadow-[0_4px_16px_-2px_rgba(138,109,27,0.35)]">
                Get Started Free
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
