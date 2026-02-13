"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";

interface BillingActionsProps {
  plan: string;
  hasStripeCustomer: boolean;
}

export function BillingActions({ plan, hasStripeCustomer }: BillingActionsProps) {
  const [loading, setLoading] = useState(false);

  async function handleManageSubscription() {
    setLoading(true);
    try {
      const res = await fetch("/api/billing/portal", { method: "POST" });
      const json = await res.json();
      if (json.data?.url) {
        window.location.href = json.data.url;
      }
    } catch {
      setLoading(false);
    }
  }

  if (plan === "free" || !hasStripeCustomer) {
    return (
      <Link href="/pricing">
        <Button
          className="cursor-pointer rounded-lg bg-[var(--brand-primary)] text-[13px] font-semibold text-white transition-all duration-200 hover:bg-[var(--brand-primary-hover)]"
        >
          Upgrade Plan
        </Button>
      </Link>
    );
  }

  return (
    <Button
      onClick={handleManageSubscription}
      disabled={loading}
      className="cursor-pointer rounded-lg bg-[var(--brand-primary)] text-[13px] font-semibold text-white transition-all duration-200 hover:bg-[var(--brand-primary-hover)]"
    >
      {loading ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Loading…
        </>
      ) : (
        "Manage Subscription"
      )}
    </Button>
  );
}
