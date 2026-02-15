import Stripe from "stripe";
import { env } from "@/lib/env";

let _stripe: Stripe | null = null;

export function getStripe(): Stripe {
  if (_stripe) return _stripe;

  _stripe = new Stripe(env.STRIPE_SECRET_KEY, {
    apiVersion: "2026-01-28.clover",
  });
  return _stripe;
}

let _planPriceMap: Record<string, string> | null = null;
let _pricePlanMap: Record<string, string> | null = null;

/** Map plan slug → Stripe Price ID (lazy to avoid reading env at module level) */
export function getPlanPriceMap(): Record<string, string> {
  if (_planPriceMap) return _planPriceMap;
  _planPriceMap = {
    starter: env.STRIPE_STARTER_PRICE_ID,
    pro: env.STRIPE_PRO_PRICE_ID,
    elite: env.STRIPE_ELITE_PRICE_ID,
  };
  return _planPriceMap;
}

/** Reverse map: Stripe Price ID → plan slug */
export function getPricePlanMap(): Record<string, string> {
  if (_pricePlanMap) return _pricePlanMap;
  _pricePlanMap = Object.fromEntries(
    Object.entries(getPlanPriceMap()).map(([plan, priceId]) => [priceId, plan])
  );
  return _pricePlanMap;
}
