"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";

interface PropFirmAccountSelectorProps {
  accounts: { id: string; name: string; propFirm: string | null }[];
}

export function PropFirmAccountSelector({
  accounts,
}: PropFirmAccountSelectorProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeAccount = searchParams.get("accountId") || "";

  const onChange = useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) => {
      const params = new URLSearchParams(searchParams.toString());
      if (e.target.value) {
        params.set("accountId", e.target.value);
      } else {
        params.delete("accountId");
      }
      router.push(`?${params.toString()}`);
    },
    [router, searchParams]
  );

  if (accounts.length <= 1) return null;

  return (
    <select
      value={activeAccount}
      onChange={onChange}
      className="cursor-pointer rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] px-3 py-1.5 text-[11px] font-medium text-[var(--text-secondary)] outline-none transition-colors hover:border-[var(--brand-border)] focus:border-[var(--border-focus)]"
    >
      {accounts.map((acc) => (
        <option key={acc.id} value={acc.id}>
          {acc.name}
        </option>
      ))}
    </select>
  );
}
