import "server-only";
import Stripe from "stripe";
import type { PaidTier } from "../plans";

// Stripe config comes only from env, so test and live keys swap without code changes.
// sk_test_… keys → test mode (cards 4242…, no real charges).
export const stripeConfigured = () => !!process.env.STRIPE_SECRET_KEY;
export const stripeTestMode = () => !process.env.STRIPE_SECRET_KEY?.startsWith("sk_live_");

let client: Stripe | null = null;
export function stripe() {
  if (!process.env.STRIPE_SECRET_KEY) throw new Error("STRIPE_SECRET_KEY missing");
  // fetch client: works on node, edge and behind HTTPS proxies
  client ??= new Stripe(process.env.STRIPE_SECRET_KEY, { appInfo: { name: "fundador" }, httpClient: Stripe.createFetchHttpClient() });
  return client;
}

const PRICE_ENV: Record<PaidTier, string> = { builder: "STRIPE_PRICE_BUILDER", founder: "STRIPE_PRICE_FOUNDER", studio: "STRIPE_PRICE_STUDIO" };

export function priceId(tier: PaidTier) {
  const id = process.env[PRICE_ENV[tier]];
  if (!id) throw new Error(`${PRICE_ENV[tier]} missing`);
  return id;
}
export function tierFromPrice(id: string | null | undefined): PaidTier | null {
  if (!id) return null;
  return (Object.keys(PRICE_ENV) as PaidTier[]).find((t) => process.env[PRICE_ENV[t]] === id) ?? null;
}
/** 50% off forever, applied to founder for the Founding 100. */
export const foundingCoupon = () => process.env.STRIPE_COUPON_FOUNDING || null;
