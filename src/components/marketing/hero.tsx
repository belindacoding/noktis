import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";

function MockDashboard() {
  return (
    <div className="relative w-full max-w-lg animate-fade-up delay-300">
      {/* Outer frame */}
      <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-[0_8px_40px_-12px_rgba(0,0,0,0.1)] overflow-hidden">
        {/* Mini header */}
        <div className="flex items-center gap-2 border-b border-[var(--border-default)] px-4 py-2.5">
          <div className="flex gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#e05c5c]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#e8a030]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#2ba866]" />
          </div>
          <span className="ml-2 text-[10px] font-medium tracking-wide text-[var(--text-faint)] uppercase">
            ForexEdge Dashboard
          </span>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-3 gap-px bg-[var(--border-subtle)] p-px">
          {[
            { label: "Win Rate", value: "68.4%", color: "var(--color-profit)" },
            { label: "Today P&L", value: "+$1,240", color: "var(--color-profit)" },
            { label: "Daily Loss", value: "1.8%", color: "var(--session-london)" },
          ].map((stat) => (
            <div key={stat.label} className="bg-[var(--bg-card)] px-4 py-3">
              <p className="text-[10px] font-medium text-[var(--text-faint)] uppercase tracking-wider">
                {stat.label}
              </p>
              <p
                className="mt-0.5 text-lg font-bold"
                style={{ color: stat.color }}
              >
                {stat.value}
              </p>
            </div>
          ))}
        </div>

        {/* Mini chart area */}
        <div className="px-4 py-3">
          <div className="flex items-end justify-between gap-1 h-16">
            {[32, 45, 28, 52, 48, 60, 42, 55, 38, 65, 58, 72, 62, 78, 70, 85].map(
              (h, i) => (
                <div
                  key={i}
                  className="flex-1 rounded-sm transition-all duration-200"
                  style={{
                    height: `${h}%`,
                    backgroundColor:
                      h > 50
                        ? "var(--color-profit)"
                        : "var(--color-loss)",
                    opacity: 0.7 + (i / 16) * 0.3,
                  }}
                />
              )
            )}
          </div>
          <div className="mt-2 flex items-center justify-between">
            <span className="text-[10px] text-[var(--text-faint)]">Jan 15</span>
            <span className="text-[10px] text-[var(--text-faint)]">Feb 10</span>
          </div>
        </div>

        {/* Session bar */}
        <div className="flex items-center gap-3 border-t border-[var(--border-default)] px-4 py-2">
          {[
            { name: "Asian", color: "var(--session-asian)", active: false },
            { name: "London", color: "var(--session-london)", active: true },
            { name: "NY", color: "var(--session-newyork)", active: false },
          ].map((s) => (
            <div key={s.name} className="flex items-center gap-1.5">
              <span
                className={`h-1.5 w-1.5 rounded-full ${s.active ? "animate-pulse-dot" : ""}`}
                style={{ backgroundColor: s.color }}
              />
              <span
                className="text-[10px] font-medium"
                style={{
                  color: s.active ? s.color : "var(--text-faint)",
                }}
              >
                {s.name}
              </span>
            </div>
          ))}
          <span className="ml-auto text-[10px] font-medium text-[var(--color-profit)]">
            COMPLIANT
          </span>
        </div>
      </div>

      {/* Floating compliance card */}
      <div className="absolute -right-4 -bottom-4 animate-fade-up delay-500 rounded-lg border border-[var(--color-profit-border)] bg-[var(--color-profit-bg)] px-3 py-2 shadow-sm">
        <div className="flex items-center gap-2">
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--color-profit)] text-[10px] font-bold text-white">
            &#10003;
          </span>
          <div>
            <p className="text-[10px] font-semibold text-[var(--color-profit)]">FTMO Compliant</p>
            <p className="text-[9px] text-[var(--text-muted)]">Daily loss: 1.8% / 5%</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function Hero() {
  return (
    <section className="relative overflow-hidden">
      {/* Dot grid background */}
      <div className="pointer-events-none absolute inset-0 bg-dot-pattern opacity-40" />

      <div className="relative mx-auto max-w-6xl px-4 pb-20 pt-20 sm:px-6 lg:px-8 lg:pt-28">
        <div className="grid items-center gap-12 lg:grid-cols-[1fr,1.1fr] lg:gap-16">
          {/* Left — Copy */}
          <div>
            {/* Eyebrow */}
            <div className="animate-fade-up inline-flex items-center gap-2 rounded-md border border-[var(--border-default)] bg-[var(--bg-card)] px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-[var(--text-muted)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--brand-primary)] animate-pulse-dot" />
              For Prop Firm Traders
            </div>

            <h1 className="animate-fade-up delay-100 mt-6 text-[clamp(2rem,5vw,3.25rem)] font-extrabold leading-[1.1] tracking-tight text-[var(--text-primary)]">
              Stop guessing.
              <br />
              <span className="text-[var(--brand-primary)]">Start seeing your edge.</span>
            </h1>

            <p className="animate-fade-up delay-200 mt-5 max-w-md text-[15px] leading-relaxed text-[var(--text-secondary)]">
              Auto-sync trades from MT4/MT5 via our Expert Advisor. Forex sessions, pip calculations, and prop firm rules built in. AI-powered pattern detection finds what you miss.
            </p>

            <div className="animate-fade-up delay-300 mt-8 flex flex-wrap items-center gap-3">
              <Link href="/sign-up">
                <Button className="h-11 cursor-pointer gap-2 rounded-lg bg-[var(--brand-primary)] px-6 text-[14px] font-semibold text-white shadow-[0_2px_8px_-2px_rgba(138,109,27,0.25)] transition-all duration-200 hover:bg-[var(--brand-primary-hover)] hover:shadow-[0_4px_16px_-2px_rgba(138,109,27,0.35)]">
                  Start Free — No Card Required
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/pricing">
                <Button
                  variant="outline"
                  className="h-11 cursor-pointer rounded-lg border-[var(--border-default)] px-6 text-[14px] font-semibold transition-colors duration-200 hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"
                >
                  View Pricing
                </Button>
              </Link>
            </div>

            {/* Social proof */}
            <div className="animate-fade-up delay-400 mt-8 flex items-center gap-4">
              <div className="flex -space-x-2">
                {["#8a6d1b", "#3b82f6", "#8b5cf6", "#ef4444"].map((c, i) => (
                  <div
                    key={i}
                    className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-[var(--bg-page)] text-[9px] font-bold text-white"
                    style={{ backgroundColor: c }}
                  >
                    {["JK", "MT", "AL", "SR"][i]}
                  </div>
                ))}
              </div>
              <p className="text-[12.5px] text-[var(--text-muted)]">
                <span className="font-semibold text-[var(--text-primary)]">2,400+</span> traders
                tracking with ForexEdge
              </p>
            </div>
          </div>

          {/* Right — Mock Dashboard */}
          <MockDashboard />
        </div>
      </div>
    </section>
  );
}
