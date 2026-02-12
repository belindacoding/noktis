export const CHART_COLORS = {
  profit: "var(--color-profit)",
  loss: "var(--color-loss)",
  brand: "var(--brand-primary)",
  grid: "var(--border-subtle)",
  axis: "var(--text-faint)",
  tooltipBg: "var(--bg-card)",
  tooltipBorder: "var(--border-default)",
  tooltipText: "var(--text-primary)",
  subtleText: "var(--text-muted)",
} as const;

export const SESSION_COLORS: Record<string, string> = {
  asian: "var(--session-asian)",
  london_open: "var(--session-london)",
  london: "var(--session-london)",
  overlap: "var(--session-overlap)",
  new_york: "var(--session-newyork)",
  off_hours: "var(--text-faint)",
};

export const SESSION_LABELS: Record<string, string> = {
  asian: "Asian",
  london_open: "London Open",
  london: "London",
  overlap: "Overlap",
  new_york: "New York",
  off_hours: "Off Hours",
};

export const DAY_LABELS: Record<string, string> = {
  monday: "Mon",
  tuesday: "Tue",
  wednesday: "Wed",
  thursday: "Thu",
  friday: "Fri",
};

export const CHART_AXIS_STYLE = {
  fontSize: 10,
  fill: "var(--text-faint)",
  fontFamily: "var(--font-sans)",
} as const;

export const CHART_TOOLTIP_STYLE = {
  backgroundColor: "var(--bg-card)",
  border: "1px solid var(--border-default)",
  borderRadius: "12px",
  padding: "10px 14px",
  boxShadow: "0 4px 16px -4px rgba(0,0,0,0.12)",
} as const;
