// One-time Stripe setup for fundador. Safe to re-run (looks things up before creating).
//   STRIPE_SECRET_KEY=sk_test_... node scripts/stripe-setup.mjs
// Creates the 3 monthly prices, the Founding 100 coupon (50% off forever) and the
// customer portal config, then prints the env lines to paste into .env.local.
// Refuses live keys unless you pass --live.
import Stripe from "stripe";

const key = process.env.STRIPE_SECRET_KEY;
if (!key) throw new Error("set STRIPE_SECRET_KEY");
if (key.startsWith("sk_live_") && !process.argv.includes("--live")) throw new Error("live key: pass --live if you really mean it");
const stripe = new Stripe(key, { httpClient: Stripe.createFetchHttpClient() });
const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

const PLANS = [
  { tier: "builder", amount: 900, name: "fundador builder", description: "join up to 3 teams · fundi basic · check-ins" },
  { tier: "founder", amount: 2900, name: "fundador founder", description: "post and lead up to 10 ideas · full fundi pm" },
  { tier: "studio", amount: 9900, name: "fundador studio", description: "unlimited ideas · priority fundi" },
];

const env = {};
for (const p of PLANS) {
  const lookup = `fundador_${p.tier}_monthly`;
  let price = (await stripe.prices.list({ lookup_keys: [lookup], limit: 1 })).data[0];
  if (!price) {
    const product = await stripe.products.create({ name: p.name, description: p.description, metadata: { tier: p.tier } });
    price = await stripe.prices.create({ product: product.id, currency: "usd", unit_amount: p.amount, recurring: { interval: "month" }, lookup_key: lookup, metadata: { tier: p.tier } });
  }
  env[`STRIPE_PRICE_${p.tier.toUpperCase()}`] = price.id;
}

const couponId = "founding-100";
const coupon = await stripe.coupons.retrieve(couponId).catch(() => null)
  ?? await stripe.coupons.create({ id: couponId, name: "founding 100 · 50% for life", percent_off: 50, duration: "forever" });
env.STRIPE_COUPON_FOUNDING = coupon.id;

// Portal: card, invoices and email only. Plan changes and cancel happen in the app (Figma 13.06–13.07).
const configs = await stripe.billingPortal.configurations.list({ limit: 10 });
if (!configs.data.some((c) => c.metadata?.app === "fundador")) {
  await stripe.billingPortal.configurations.create({
    business_profile: { headline: "fundador · plan + billing" },
    default_return_url: `${site}/billing`,
    features: {
      payment_method_update: { enabled: true },
      invoice_history: { enabled: true },
      customer_update: { enabled: true, allowed_updates: ["email", "address"] },
      subscription_cancel: { enabled: false },
    },
    metadata: { app: "fundador" },
  }).then((c) => stripe.billingPortal.configurations.update(c.id, { active: true }));
}

console.log("\n# paste into .env.local");
for (const [k, v] of Object.entries(env)) console.log(`${k}=${v}`);
console.log("\nnext: stripe listen --forward-to localhost:3000/api/stripe/webhook  (prints STRIPE_WEBHOOK_SECRET)");
