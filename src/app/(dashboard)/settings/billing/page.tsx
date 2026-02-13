import { auth } from "@clerk/nextjs/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { getStripe } from "@/lib/stripe";
import { BillingActions } from "./billing-actions";
import type Stripe from "stripe";

const PLAN_LABELS: Record<string, string> = {
  free: "Free",
  starter: "Starter",
  pro: "Pro",
  elite: "Elite",
};

export default async function BillingPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const params = await searchParams;
  const { userId: clerkId } = await auth();
  if (!clerkId) redirect("/sign-in");

  const user = await db.query.users.findFirst({
    where: eq(users.clerkId, clerkId),
  });
  if (!user) redirect("/sign-in");

  let subscription: Stripe.Subscription | null = null;
  if (user.stripeSubscriptionId) {
    try {
      const stripe = getStripe();
      subscription = await stripe.subscriptions.retrieve(
        user.stripeSubscriptionId
      );
    } catch {
      // Subscription may have been deleted — treat as no subscription
    }
  }

  const isActive = subscription?.status === "active";
  const isPastDue = subscription?.status === "past_due";
  const isCanceled =
    subscription?.status === "canceled" ||
    subscription?.cancel_at_period_end === true;
  const periodEnd = subscription?.items.data[0]?.current_period_end;
  const nextBilling = periodEnd ? new Date(periodEnd * 1000) : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">
          Billing
        </h1>
        <p className="mt-1 text-[13.5px] text-[var(--text-muted)]">
          Manage your subscription and billing details
        </p>
      </div>

      {params.success === "true" && (
        <div className="rounded-lg border border-green-500/30 bg-green-500/10 px-4 py-3 text-[13.5px] text-green-700 dark:text-green-400">
          Subscription activated successfully! Welcome to Noktis{" "}
          {PLAN_LABELS[user.plan] || user.plan}.
        </div>
      )}

      <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-7">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Current Plan
            </p>
            <div className="mt-1.5 flex items-center gap-2.5">
              <h2 className="text-xl font-bold text-[var(--text-primary)]">
                {PLAN_LABELS[user.plan] || user.plan}
              </h2>
              {isActive && (
                <span className="inline-flex items-center rounded-full bg-green-500/10 px-2 py-0.5 text-[11px] font-medium text-green-700 dark:text-green-400">
                  Active
                </span>
              )}
              {isPastDue && (
                <span className="inline-flex items-center rounded-full bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-400">
                  Past Due
                </span>
              )}
              {isCanceled && (
                <span className="inline-flex items-center rounded-full bg-red-500/10 px-2 py-0.5 text-[11px] font-medium text-red-700 dark:text-red-400">
                  {subscription?.cancel_at_period_end
                    ? "Cancels at period end"
                    : "Canceled"}
                </span>
              )}
            </div>
          </div>
        </div>

        {nextBilling && (
          <div className="mt-5 border-t border-[var(--border-subtle)] pt-5">
            <p className="text-[12px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              {isCanceled ? "Access Until" : "Next Billing Date"}
            </p>
            <p className="mt-1 text-[14px] text-[var(--text-primary)]">
              {nextBilling.toLocaleDateString("en-US", {
                month: "long",
                day: "numeric",
                year: "numeric",
              })}
            </p>
          </div>
        )}

        <div className="mt-6">
          <BillingActions
            plan={user.plan}
            hasStripeCustomer={!!user.stripeCustomerId}
          />
        </div>
      </div>
    </div>
  );
}
