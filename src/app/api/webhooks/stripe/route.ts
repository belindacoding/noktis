import { NextResponse } from "next/server";
import { getStripe, PRICE_PLAN_MAP } from "@/lib/stripe";
import {
  getUserByStripeCustomerId,
  updateUserSubscription,
  clearUserSubscription,
} from "@/db/queries/subscriptions";
import { getResend } from "@/lib/resend";
import type Stripe from "stripe";

export async function POST(req: Request) {
  const body = await req.text();
  const signature = req.headers.get("stripe-signature");

  if (!signature) {
    return NextResponse.json(
      { error: "Missing stripe-signature header" },
      { status: 401 }
    );
  }

  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    console.error("[stripe-webhook] STRIPE_WEBHOOK_SECRET is not set");
    return NextResponse.json(
      { error: "Webhook not configured" },
      { status: 500 }
    );
  }

  const stripe = getStripe();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
  } catch (err) {
    console.error("[stripe-webhook] Signature verification failed:", err);
    return NextResponse.json(
      { error: "Invalid signature" },
      { status: 400 }
    );
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        await handleCheckoutCompleted(
          event.data.object as Stripe.Checkout.Session
        );
        break;
      }
      case "customer.subscription.updated": {
        await handleSubscriptionUpdated(
          event.data.object as Stripe.Subscription
        );
        break;
      }
      case "customer.subscription.deleted": {
        await handleSubscriptionDeleted(
          event.data.object as Stripe.Subscription
        );
        break;
      }
      case "invoice.payment_failed": {
        await handlePaymentFailed(event.data.object as Stripe.Invoice);
        break;
      }
    }
  } catch (err) {
    console.error(`[stripe-webhook] Error processing ${event.type}:`, err);
    // Still return 200 — don't cause Stripe to retry on processing errors
  }

  return NextResponse.json({ received: true });
}

async function handleCheckoutCompleted(session: Stripe.Checkout.Session) {
  if (session.mode !== "subscription") return;

  const userId = session.metadata?.userId;
  const plan = session.metadata?.plan;
  if (!userId || !plan) {
    console.error("[stripe-webhook] checkout.session.completed missing metadata");
    return;
  }

  const customerId =
    typeof session.customer === "string"
      ? session.customer
      : session.customer?.id;
  const subscriptionId =
    typeof session.subscription === "string"
      ? session.subscription
      : session.subscription?.id;

  if (!customerId || !subscriptionId) return;

  await updateUserSubscription(userId, {
    plan,
    stripeCustomerId: customerId,
    stripeSubscriptionId: subscriptionId,
  });
}

async function handleSubscriptionUpdated(subscription: Stripe.Subscription) {
  const customerId =
    typeof subscription.customer === "string"
      ? subscription.customer
      : subscription.customer?.id;
  if (!customerId) return;

  const user = await getUserByStripeCustomerId(customerId);
  if (!user) return;

  // Resolve plan from the first line item's price
  const priceId = subscription.items.data[0]?.price?.id;
  if (!priceId) return;

  const plan = PRICE_PLAN_MAP[priceId];
  if (!plan) return;

  // Only update if the plan actually changed
  if (user.plan !== plan) {
    await updateUserSubscription(user.id, {
      plan,
      stripeSubscriptionId: subscription.id,
    });
  }
}

async function handleSubscriptionDeleted(subscription: Stripe.Subscription) {
  const customerId =
    typeof subscription.customer === "string"
      ? subscription.customer
      : subscription.customer?.id;
  if (!customerId) return;

  const user = await getUserByStripeCustomerId(customerId);
  if (!user) return;

  await clearUserSubscription(user.id);
}

async function handlePaymentFailed(invoice: Stripe.Invoice) {
  const customerId =
    typeof invoice.customer === "string"
      ? invoice.customer
      : invoice.customer?.id;
  if (!customerId) return;

  const user = await getUserByStripeCustomerId(customerId);
  if (!user) return;

  // Non-blocking email — don't fail the webhook
  try {
    const resend = getResend();
    await resend.emails.send({
      from: "Noktis <noreply@noktis.ai>",
      to: user.email,
      subject: "Payment failed — action required",
      html: `
        <h2>Your payment failed</h2>
        <p>Hi${user.name ? ` ${user.name}` : ""},</p>
        <p>We were unable to process your latest subscription payment for Noktis.</p>
        <p>Please update your payment method to keep your <strong>${user.plan}</strong> plan active.</p>
        <p><a href="${process.env.NEXT_PUBLIC_APP_URL || "https://noktis.ai"}/settings/billing">Update payment method</a></p>
        <p>If you have any questions, reply to this email.</p>
        <p>— The Noktis Team</p>
      `,
    });
  } catch (err) {
    console.error("[stripe-webhook] Failed to send payment failure email:", err);
  }
}
