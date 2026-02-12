import { cn } from "@/lib/utils";
import type { InferSelectModel } from "drizzle-orm";
import type { trades } from "@/db/schema";
import { toNum } from "@/lib/utils/analytics";

type Trade = InferSelectModel<typeof trades>;

function CardWrapper({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5">
      <p className="mb-4 text-[10px] font-semibold uppercase tracking-widest text-[var(--text-faint)]">
        {title}
      </p>
      {children}
    </div>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between py-1.5">
      <span className="text-[12px] text-[var(--text-muted)]">{label}</span>
      <span className="text-[12.5px] font-medium tabular-nums text-[var(--text-primary)]">
        {value}
      </span>
    </div>
  );
}

// ── Trade Summary Card ───────────────────────────────────────────

export function TradeSummaryCard({ trade }: { trade: Trade }) {
  const pnl = toNum(trade.profitLoss);
  const pips = toNum(trade.pips);
  const rMultiple = toNum(trade.rMultiple);
  const lotSize = toNum(trade.lotSize);
  const isProfit = pnl > 0;

  return (
    <CardWrapper title="Summary">
      <div className="mb-4 text-center">
        <p
          className={cn(
            "text-[28px] font-extrabold tabular-nums tracking-tight",
            isProfit ? "text-[var(--color-profit)]" : "text-[var(--color-loss)]"
          )}
        >
          {pnl >= 0 ? "+" : ""}${pnl.toFixed(2)}
        </p>
      </div>
      <div className="space-y-0.5">
        <Row
          label="Pips"
          value={
            <span
              className={cn(
                pips > 0 && "text-[var(--color-profit)]",
                pips < 0 && "text-[var(--color-loss)]"
              )}
            >
              {pips >= 0 ? "+" : ""}
              {pips.toFixed(1)}
            </span>
          }
        />
        {rMultiple !== 0 && <Row label="R-Multiple" value={`${rMultiple >= 0 ? "+" : ""}${rMultiple.toFixed(2)}R`} />}
        <Row label="Lot Size" value={lotSize.toFixed(2)} />
      </div>
    </CardWrapper>
  );
}

// ── Entry / Exit Card ────────────────────────────────────────────

export function EntryExitCard({ trade }: { trade: Trade }) {
  const isJpy = trade.symbol.includes("JPY");
  const isXau = trade.symbol === "XAUUSD";
  const decimals = isJpy || isXau ? 2 : 5;

  const entry = toNum(trade.entryPrice);
  const exit = trade.exitPrice ? toNum(trade.exitPrice) : null;
  const sl = trade.stopLoss ? toNum(trade.stopLoss) : null;
  const tp = trade.takeProfit ? toNum(trade.takeProfit) : null;

  return (
    <CardWrapper title="Entry & Exit">
      <div className="space-y-0.5">
        <Row label="Entry Price" value={entry.toFixed(decimals)} />
        <Row label="Exit Price" value={exit != null ? exit.toFixed(decimals) : "—"} />
        {sl != null && (
          <Row
            label="Stop Loss"
            value={
              <span className="text-[var(--color-loss)]">
                {sl.toFixed(decimals)}
              </span>
            }
          />
        )}
        {tp != null && (
          <Row
            label="Take Profit"
            value={
              <span className="text-[var(--color-profit)]">
                {tp.toFixed(decimals)}
              </span>
            }
          />
        )}
      </div>
    </CardWrapper>
  );
}

// ── Timing Card ──────────────────────────────────────────────────

const SESSION_COLORS: Record<string, string> = {
  asian: "var(--session-asian)",
  london_open: "var(--session-london)",
  london: "var(--session-london)",
  overlap: "var(--session-overlap)",
  new_york: "var(--session-newyork)",
  off_hours: "var(--text-faint)",
};

const SESSION_LABELS: Record<string, string> = {
  asian: "Asian",
  london_open: "London Open",
  london: "London",
  overlap: "Overlap",
  new_york: "New York",
  off_hours: "Off Hours",
};

function formatDuration(mins: number | null): string {
  if (mins == null) return "—";
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h >= 24) {
    const d = Math.floor(h / 24);
    const remainH = h % 24;
    return `${d}d ${remainH}h`;
  }
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export function TimingCard({ trade }: { trade: Trade }) {
  const sessionColor = SESSION_COLORS[trade.session || ""] || "var(--text-faint)";

  return (
    <CardWrapper title="Timing">
      <div className="space-y-0.5">
        <Row
          label="Opened"
          value={new Date(trade.openedAt).toLocaleString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            hour12: false,
          })}
        />
        <Row
          label="Closed"
          value={
            trade.closedAt
              ? new Date(trade.closedAt).toLocaleString("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                  hour12: false,
                })
              : "—"
          }
        />
        <Row label="Duration" value={formatDuration(trade.durationMins)} />
        <Row
          label="Session"
          value={
            trade.session ? (
              <span
                className="inline-block rounded-full border px-2 py-0.5 text-[10px] font-medium"
                style={{
                  color: sessionColor,
                  borderColor: `${sessionColor}40`,
                  backgroundColor: `${sessionColor}10`,
                }}
              >
                {SESSION_LABELS[trade.session] || trade.session}
              </span>
            ) : (
              "—"
            )
          }
        />
        <Row
          label="Day"
          value={
            trade.dayOfWeek
              ? trade.dayOfWeek.charAt(0).toUpperCase() + trade.dayOfWeek.slice(1)
              : "—"
          }
        />
      </div>
    </CardWrapper>
  );
}

// ── Psychology Card ──────────────────────────────────────────────

const EMOTION_COLORS: Record<string, string> = {
  calm: "var(--color-info)",
  confident: "var(--color-profit)",
  disciplined: "var(--color-profit)",
  fearful: "var(--color-warning)",
  anxious: "var(--color-warning)",
  fomo: "var(--color-loss)",
  revenge: "var(--color-loss)",
  bored: "var(--text-muted)",
  greedy: "var(--color-loss)",
};

export function PsychologyCard({ trade }: { trade: Trade }) {
  const hasContent =
    trade.emotionTag ||
    trade.confidence ||
    (trade.setupTags && trade.setupTags.length > 0) ||
    trade.notesBefore ||
    trade.notesAfter ||
    trade.isPlanned ||
    trade.ruleFollowed != null;

  if (!hasContent) return null;

  const emotionColor = EMOTION_COLORS[trade.emotionTag || ""] || "var(--text-muted)";

  return (
    <CardWrapper title="Psychology & Notes">
      <div className="space-y-3">
        {trade.emotionTag && (
          <div className="flex items-center justify-between">
            <span className="text-[12px] text-[var(--text-muted)]">Emotion</span>
            <span
              className="inline-block rounded-full border px-2 py-0.5 text-[10px] font-medium capitalize"
              style={{
                color: emotionColor,
                borderColor: `${emotionColor}40`,
                backgroundColor: `${emotionColor}10`,
              }}
            >
              {trade.emotionTag}
            </span>
          </div>
        )}

        {trade.confidence != null && (
          <div className="flex items-center justify-between">
            <span className="text-[12px] text-[var(--text-muted)]">Confidence</span>
            <div className="flex gap-0.5">
              {[1, 2, 3, 4, 5].map((i) => (
                <span
                  key={i}
                  className={cn(
                    "h-2 w-2 rounded-full",
                    i <= (trade.confidence ?? 0)
                      ? "bg-[var(--brand-primary)]"
                      : "bg-[var(--border-default)]"
                  )}
                />
              ))}
            </div>
          </div>
        )}

        {trade.setupTags && trade.setupTags.length > 0 && (
          <div>
            <span className="text-[12px] text-[var(--text-muted)]">Setups</span>
            <div className="mt-1.5 flex flex-wrap gap-1">
              {trade.setupTags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-md border border-[var(--border-default)] bg-[var(--bg-subtle)] px-2 py-0.5 text-[10px] font-medium capitalize text-[var(--text-secondary)]"
                >
                  {tag.replace(/_/g, " ")}
                </span>
              ))}
            </div>
          </div>
        )}

        {(trade.isPlanned || trade.ruleFollowed != null) && (
          <div className="flex gap-3">
            {trade.isPlanned && (
              <span className="rounded-md bg-[var(--color-info-bg)] px-2 py-0.5 text-[10px] font-medium text-[var(--color-info)] border border-[var(--color-info-border)]">
                Planned
              </span>
            )}
            {trade.ruleFollowed != null && (
              <span
                className={cn(
                  "rounded-md px-2 py-0.5 text-[10px] font-medium border",
                  trade.ruleFollowed
                    ? "bg-[var(--color-profit-bg)] text-[var(--color-profit)] border-[var(--color-profit-border)]"
                    : "bg-[var(--color-loss-bg)] text-[var(--color-loss)] border-[var(--color-loss-border)]"
                )}
              >
                {trade.ruleFollowed ? "Rules Followed" : "Rules Broken"}
              </span>
            )}
          </div>
        )}

        {trade.notesBefore && (
          <div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-faint)]">
              Notes Before
            </span>
            <p className="mt-1 text-[12.5px] leading-relaxed text-[var(--text-secondary)]">
              {trade.notesBefore}
            </p>
          </div>
        )}

        {trade.notesAfter && (
          <div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-faint)]">
              Notes After
            </span>
            <p className="mt-1 text-[12.5px] leading-relaxed text-[var(--text-secondary)]">
              {trade.notesAfter}
            </p>
          </div>
        )}
      </div>
    </CardWrapper>
  );
}

// ── Metadata Card ────────────────────────────────────────────────

export function MetadataCard({ trade }: { trade: Trade }) {
  const hasMetadata = trade.importSource || trade.externalId;
  if (!hasMetadata) return null;

  return (
    <CardWrapper title="Metadata">
      <div className="space-y-0.5">
        {trade.importSource && (
          <Row label="Import Source" value={trade.importSource} />
        )}
        {trade.externalId && (
          <Row label="External ID" value={trade.externalId} />
        )}
        <Row
          label="Created"
          value={new Date(trade.createdAt).toLocaleString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          })}
        />
        <Row
          label="Updated"
          value={new Date(trade.updatedAt).toLocaleString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          })}
        />
      </div>
    </CardWrapper>
  );
}
