export default function OnboardingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[var(--bg-page)]">
      {/* Thin top bar with logo */}
      <div className="flex h-12 items-center border-b border-[var(--border-default)] px-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-6 w-6 items-center justify-center rounded-md bg-[var(--brand-primary)]">
            <span className="text-[9px] font-extrabold tracking-tight text-white">
              N
            </span>
          </div>
          <span className="text-[14px] font-bold tracking-tight text-[var(--text-primary)]">
            Noktis
          </span>
        </div>
      </div>

      {/* Centered content */}
      <main className="mx-auto max-w-2xl px-4 py-10">{children}</main>
    </div>
  );
}
