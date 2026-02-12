export default async function AccountDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-[var(--text-primary)]">
        Account Detail
      </h1>
      <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-7">
        <p className="text-[13.5px] text-[var(--text-muted)]">
          Account {id} details and prop firm rules will be displayed here.
        </p>
      </div>
    </div>
  );
}
