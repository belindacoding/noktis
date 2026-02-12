interface AnalyticsCardProps {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}

export function AnalyticsCard({ title, action, children }: AnalyticsCardProps) {
  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)]">
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3">
        <h2 className="text-[13px] font-semibold text-[var(--text-primary)]">
          {title}
        </h2>
        {action}
      </div>
      <div className="p-5">{children}</div>
    </div>
  );
}
