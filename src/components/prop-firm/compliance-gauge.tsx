import { cn } from "@/lib/utils";

interface ComplianceGaugeProps {
  label: string;
  percentage: number;
  type: "risk" | "target";
  subtitle?: string;
}

/**
 * SVG semi-circular arc gauge for compliance metrics.
 *
 * - Risk gauges: green → yellow → red as % increases (bad to exceed)
 * - Target gauges: red → yellow → green as % increases (good to reach)
 */
export function ComplianceGauge({
  label,
  percentage,
  type,
  subtitle,
}: ComplianceGaugeProps) {
  const clamped = Math.max(0, Math.min(percentage, 100));
  const breached = type === "risk" && percentage >= 100;

  // SVG arc parameters
  const cx = 60;
  const cy = 56;
  const r = 44;
  const startAngle = Math.PI; // 180°
  const endAngle = 0; // 0°
  const totalArc = Math.PI; // 180° sweep

  // Background arc (full semi-circle)
  const bgX1 = cx + r * Math.cos(startAngle);
  const bgY1 = cy - r * Math.sin(startAngle);
  const bgX2 = cx + r * Math.cos(endAngle);
  const bgY2 = cy - r * Math.sin(endAngle);
  const bgPath = `M ${bgX1} ${bgY1} A ${r} ${r} 0 0 1 ${bgX2} ${bgY2}`;

  // Value arc
  const valueAngle = startAngle - (clamped / 100) * totalArc;
  const vX2 = cx + r * Math.cos(valueAngle);
  const vY2 = cy - r * Math.sin(valueAngle);
  const largeArc = clamped > 50 ? 1 : 0;
  const valuePath =
    clamped > 0
      ? `M ${bgX1} ${bgY1} A ${r} ${r} 0 ${largeArc} 1 ${vX2} ${vY2}`
      : "";

  // Color based on type and percentage
  const getColor = () => {
    if (type === "risk") {
      if (percentage >= 80) return "var(--color-loss)";
      if (percentage >= 50) return "var(--color-warning)";
      return "var(--color-profit)";
    }
    // target
    if (percentage >= 80) return "var(--color-profit)";
    if (percentage >= 50) return "var(--color-warning)";
    return "var(--color-loss)";
  };

  const color = getColor();

  return (
    <div
      className={cn(
        "flex flex-col items-center rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] px-4 pb-4 pt-3",
        breached && "border-[var(--color-loss-border)]"
      )}
    >
      <div className="relative">
        <svg width="120" height="66" viewBox="0 0 120 66">
          {/* Background arc */}
          <path
            d={bgPath}
            fill="none"
            stroke="var(--border-subtle)"
            strokeWidth="7"
            strokeLinecap="round"
          />
          {/* Value arc */}
          {valuePath && (
            <path
              d={valuePath}
              fill="none"
              stroke={color}
              strokeWidth="7"
              strokeLinecap="round"
              className={cn(breached && "animate-pulse")}
            />
          )}
        </svg>
        {/* Center value */}
        <div className="absolute inset-0 flex items-end justify-center pb-0.5">
          <span
            className="text-[22px] font-extrabold tracking-tight tabular-nums"
            style={{ color }}
          >
            {Math.round(percentage)}%
          </span>
        </div>
      </div>

      <p className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-faint)]">
        {label}
      </p>
      {subtitle && (
        <p className="mt-0.5 text-[10px] text-[var(--text-muted)] tabular-nums">
          {subtitle}
        </p>
      )}
    </div>
  );
}
