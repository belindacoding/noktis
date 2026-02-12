import {
  BarChart3,
  ShieldCheck,
  Bot,
  Zap,
  BookOpen,
  TrendingUp,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

interface FeatureCardProps {
  icon: LucideIcon;
  title: string;
  description: string;
  accent: string;
  detail: React.ReactNode;
}

function FeatureCard({ icon: Icon, title, description, accent, detail }: FeatureCardProps) {
  return (
    <div className="group relative flex flex-col overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] transition-all duration-200 hover:border-[var(--brand-border)] hover:shadow-[0_4px_24px_-8px_rgba(0,0,0,0.08)]">
      {/* Accent top line */}
      <div className="h-[2px] w-full" style={{ backgroundColor: accent }} />

      <div className="flex flex-1 flex-col p-6">
        <div
          className="flex h-9 w-9 items-center justify-center rounded-lg"
          style={{ backgroundColor: `${accent}18` }}
        >
          <Icon className="h-[18px] w-[18px]" style={{ color: accent }} />
        </div>

        <h3 className="mt-4 text-[14.5px] font-semibold text-[var(--text-primary)]">
          {title}
        </h3>
        <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--text-secondary)]">
          {description}
        </p>
      </div>

      {/* Visual detail */}
      <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-6 py-3">
        {detail}
      </div>
    </div>
  );
}

function SessionBars() {
  return (
    <div className="flex items-center gap-2">
      {[
        { name: "Asian", pct: 45, color: "var(--session-asian)" },
        { name: "London", pct: 72, color: "var(--session-london)" },
        { name: "NY", pct: 61, color: "var(--session-newyork)" },
      ].map((s) => (
        <div key={s.name} className="flex-1">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-medium text-[var(--text-muted)]">{s.name}</span>
            <span className="text-[10px] font-semibold" style={{ color: s.color }}>{s.pct}%</span>
          </div>
          <div className="mt-1 h-1.5 rounded-full bg-[var(--border-subtle)]">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{ width: `${s.pct}%`, backgroundColor: s.color }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function ComplianceGauge() {
  return (
    <div className="flex items-center gap-3">
      <div className="relative h-10 w-10">
        <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90">
          <circle cx="18" cy="18" r="15.9" fill="none" stroke="var(--border-subtle)" strokeWidth="3" />
          <circle cx="18" cy="18" r="15.9" fill="none" stroke="var(--color-profit)" strokeWidth="3" strokeDasharray="82 100" strokeLinecap="round" />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center text-[9px] font-bold text-[var(--color-profit)]">82%</span>
      </div>
      <div>
        <p className="text-[10px] font-semibold text-[var(--color-profit)]">On Track</p>
        <p className="text-[9px] text-[var(--text-faint)]">Profit target: $8,200 / $10,000</p>
      </div>
    </div>
  );
}

function AIPreview() {
  return (
    <div className="flex items-start gap-2">
      <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[var(--brand-light)]">
        <Bot className="h-3 w-3 text-[var(--brand-primary)]" />
      </div>
      <p className="text-[10.5px] leading-relaxed text-[var(--text-secondary)]">
        <span className="font-medium text-[var(--brand-primary)]">Pattern detected:</span> Your GBPJPY losses cluster in the first 15 mins of London open. Consider waiting for the initial volatility to settle.
      </p>
    </div>
  );
}

function EASyncPreview() {
  return (
    <div className="flex items-center gap-3">
      <div className="flex items-center gap-1.5 rounded-md border border-[var(--color-profit-border)] bg-[var(--color-profit-bg)] px-2 py-1">
        <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-profit)] animate-pulse-dot" />
        <span className="text-[10px] font-medium text-[var(--color-profit)]">EA Connected</span>
      </div>
      <span className="text-[10px] text-[var(--text-faint)]">&#8594;</span>
      <span className="text-[10px] font-medium text-[var(--text-secondary)]">Auto-syncing trades in real time</span>
    </div>
  );
}

function MiniChart() {
  return (
    <div className="flex items-end gap-[3px] h-8">
      {[3, 5, 2, 7, 4, 8, 6, 9, 5, 7, 8, 10, 6, 9, 11, 8, 10, 12].map((h, i) => (
        <div
          key={i}
          className="flex-1 rounded-sm"
          style={{
            height: `${(h / 12) * 100}%`,
            backgroundColor: i < 12 ? "var(--border-default)" : "var(--brand-primary)",
            opacity: i < 12 ? 0.6 : 1,
          }}
        />
      ))}
    </div>
  );
}

function JournalPreview() {
  return (
    <div className="flex items-center gap-3">
      {["calm", "confident", "focused"].map((tag) => (
        <span
          key={tag}
          className="rounded-md border border-[var(--border-default)] bg-[var(--bg-card)] px-2 py-0.5 text-[10px] font-medium text-[var(--text-secondary)]"
        >
          {tag}
        </span>
      ))}
      <span className="text-[10px] text-[var(--text-faint)]">+ mood tracking</span>
    </div>
  );
}

const FEATURES: FeatureCardProps[] = [
  {
    icon: BarChart3,
    title: "Session-Based Analytics",
    description:
      "See exactly how you perform across Asian, London, and New York sessions. Identify your most profitable trading windows.",
    accent: "var(--session-london)",
    detail: <SessionBars />,
  },
  {
    icon: ShieldCheck,
    title: "Prop Firm Compliance",
    description:
      "Real-time tracking of daily loss limits, max drawdown, and profit targets. Never breach your challenge rules.",
    accent: "var(--color-profit)",
    detail: <ComplianceGauge />,
  },
  {
    icon: Bot,
    title: "AI Trading Coach",
    description:
      "Claude-powered insights detect revenge trading, overtrading, and session mismatches before they cost you.",
    accent: "var(--brand-primary)",
    detail: <AIPreview />,
  },
  {
    icon: Zap,
    title: "Auto-Sync via EA",
    description:
      "Install our lightweight Expert Advisor on MT4 or MT5 and every trade syncs automatically. No manual logging, no CSV uploads.",
    accent: "var(--session-newyork)",
    detail: <EASyncPreview />,
  },
  {
    icon: TrendingUp,
    title: "Equity Curve & Heatmaps",
    description:
      "Visual equity curves, day-of-week heatmaps, and pair breakdowns. See your edge with data, not gut feeling.",
    accent: "var(--session-overlap)",
    detail: <MiniChart />,
  },
  {
    icon: BookOpen,
    title: "Trading Journal",
    description:
      "Log your mindset, pre-trade analysis, and post-trade reflections. Track emotions alongside your P&L.",
    accent: "var(--color-info)",
    detail: <JournalPreview />,
  },
];

export function Features() {
  return (
    <section className="relative px-4 py-24 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        {/* Section header — left aligned */}
        <div className="max-w-xl">
          <p className="text-[12px] font-semibold uppercase tracking-widest text-[var(--brand-primary)]">
            Built for forex
          </p>
          <h2 className="mt-3 text-[clamp(1.5rem,3vw,2.25rem)] font-bold tracking-tight text-[var(--text-primary)]">
            Generic journals weren&apos;t built for how you trade
          </h2>
          <p className="mt-3 text-[14.5px] leading-relaxed text-[var(--text-secondary)]">
            ForexEdge understands sessions, pips, lot sizes, and prop firm rules natively. Every feature is designed around the forex workflow.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature, i) => (
            <div key={feature.title} className={`animate-fade-up delay-${(i + 1) * 100}`}>
              <FeatureCard {...feature} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
