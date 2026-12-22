import "server-only";
import type Stripe from "stripe";
import { createClient, createServiceClient } from "../supabase/server";
import type { PaidTier } from "../plans";
import { addDays, checkoutTerms, effectiveTier, GRACE_DAYS, isPaidTier, monthlyFor, NO_BILLING, type Billing, type BillingStatus } from "./rules";
import { isAppleSub } from "./apple-products";
import { foundingCoupon, priceId, stripe, stripeConfigured, stripeTestMode, tierFromPrice } from "./stripe";
import type { BillingService, PortalKind } from "./service";

const iso = (s: number | null | undefined) => (s ? new Date(s * 1000).toISOString() : null);

function mapStatus(s: Stripe.Subscription.Status): BillingStatus {
  if (s === "trialing") return "trialing";
  if (s === "active") return "active";
  if (s === "past_due") return "past_due";
  if (s === "unpaid") return "past_due"; // retries exhausted: grace has run out, access is off
  return "canceled";
}

/**
 * Mirror one Stripe subscription into Supabase. Called by the webhook and right after
 * our own mutations, so the UI never waits on webhook delivery.
 */
export async function syncSubscription(sub: Stripe.Subscription, opts: { paymentFailed?: boolean; paid?: boolean } = {}) {
  const sb = createServiceClient();
  const customerId = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
  let userId = sub.metadata.user_id;
  if (!userId) {
    const { data } = await sb.from("profiles").select("id").eq("stripe_customer_id", customerId).maybeSingle();
    userId = data?.id;
  }
  if (!userId) return;

  const item = sub.items.data[0];
  const tier = tierFromPrice(item?.price.id) ?? (isPaidTier(sub.metadata.tier) ? sub.metadata.tier : null);
  if (!tier) return;
  const status = mapStatus(sub.status);
  const { data: prev } = await sb.from("subscriptions").select("grace_until").eq("id", sub.id).maybeSingle();
  let graceUntil: string | null = prev?.grace_until ?? null;
  if (opts.paid || status === "active" || status === "trialing") graceUntil = null;
  if ((opts.paymentFailed || status === "past_due") && !graceUntil) graceUntil = addDays(Date.now(), GRACE_DAYS).toISOString();
  if (sub.status === "unpaid") graceUntil = new Date().toISOString();

  await sb.from("subscriptions").upsert({
    id: sub.id, user_id: userId, tier, status, price_id: item?.price.id ?? null,
    trial_ends_at: iso(sub.trial_end), current_period_end: iso(item?.current_period_end),
    cancel_at: sub.cancel_at_period_end || sub.cancel_at ? iso(sub.cancel_at ?? item?.current_period_end) : null,
    grace_until: graceUntil, founding: sub.metadata.founding === "true", stripe_customer_id: customerId, updated_at: new Date().toISOString(),
  });
  await sb.from("profiles").update({
    plan: effectiveTier({ tier, status, graceUntil }),
    stripe_customer_id: customerId,
    ...(sub.trial_end ? { trial_used: true } : {}),
  }).eq("id", userId);
  return { userId, tier, status };
}

async function me() {
  const sb = await createClient();
  const { data } = await sb.auth.getUser();
  if (!data.user) throw new Error("signed out");
  const admin = createServiceClient();
  const { data: profile } = await admin.from("profiles").select("id, plan, founding_number, stripe_customer_id, trial_used").eq("id", data.user.id).single();
  const { data: sub } = await admin.from("subscriptions").select("*").eq("user_id", data.user.id)
    .neq("status", "canceled").order("created_at", { ascending: false }).limit(1).maybeSingle();
  return { user: data.user, profile: profile!, sub, admin };
}

async function ensureCustomer(ctx: Awaited<ReturnType<typeof me>>) {
  if (ctx.profile.stripe_customer_id) return ctx.profile.stripe_customer_id as string;
  const c = await stripe().customers.create({ email: ctx.user.email, metadata: { user_id: ctx.user.id } });
  await ctx.admin.from("profiles").update({ stripe_customer_id: c.id }).eq("id", ctx.user.id);
  return c.id;
}

async function mutate(subId: string, params: Stripe.SubscriptionUpdateParams) {
  await syncSubscription(await stripe().subscriptions.update(subId, params));
}

export const liveBilling: BillingService = {
  async read(opts) {
    if (!stripeConfigured()) return NO_BILLING;
    const { user, profile, sub } = await me();
    const founding = profile.founding_number ? { number: profile.founding_number as number, phase: null, freeUntil: null } : null;
    const base: Billing = { ...NO_BILLING, email: user.email ?? null, trialUsed: profile.trial_used, founding, testMode: stripeTestMode() };
    if (!sub) return base;

    const tier = sub.tier as PaidTier;
    const apple = isAppleSub(sub.id);
    const halfFounder = sub.founding && tier === "founder";
    let paymentMethod: string | null = null;
    let invoices = 0;
    if (opts?.details && !apple) try {
      const s = await stripe().subscriptions.retrieve(sub.id, { expand: ["default_payment_method"] });
      const pm = s.default_payment_method as Stripe.PaymentMethod | null;
      if (pm?.card) paymentMethod = `${pm.card.brand} ··· ${pm.card.last4}`;
      else if (pm?.type) paymentMethod = pm.type.replace(/_/g, " ");
      invoices = (await stripe().invoices.list({ subscription: sub.id, status: "paid", limit: 100 })).data.length;
    } catch { /* stripe unreachable: show what we mirrored */ }

    return {
      ...base,
      tier: profile.plan, subscribedTier: tier, provider: apple ? "apple" : "stripe", status: sub.status, trialEndsAt: sub.trial_ends_at, periodEnd: sub.current_period_end,
      cancelAt: sub.cancel_at, graceUntil: sub.grace_until, paymentMethod, invoices, monthly: monthlyFor(tier, halfFounder),
      founding: founding && sub.founding
        ? { ...founding, phase: halfFounder ? "half_founder" : sub.status === "trialing" ? "free_builder" : "builder", freeUntil: tier === "builder" ? sub.trial_ends_at : null }
        : founding,
    };
  },

  async start(tier, next, origin) {
    const ctx = await me();
    if (ctx.sub && ctx.sub.status !== "canceled") {
      await this.change(tier);
      return next;
    }
    const isFounding = !!ctx.profile.founding_number;
    const terms = checkoutTerms(tier, { founding: isFounding, trialUsed: ctx.profile.trial_used });
    const coupon = terms.halfFounder ? foundingCoupon() : null;
    const back = `${origin}/api/billing/return?tier=${tier}&next=${encodeURIComponent(next)}&session_id={CHECKOUT_SESSION_ID}`;
    const session = await stripe().checkout.sessions.create({
      mode: "subscription",
      customer: await ensureCustomer(ctx),
      client_reference_id: ctx.user.id,
      line_items: [{ price: priceId(tier), quantity: 1 }],
      payment_method_collection: "always",
      ...(coupon ? { discounts: [{ coupon }] } : {}),
      subscription_data: {
        ...(terms.trialEnd ? { trial_end: Math.floor(+terms.trialEnd / 1000) } : {}),
        metadata: { user_id: ctx.user.id, tier, founding: String(isFounding) },
      },
      success_url: back,
      cancel_url: `${origin}/plans`,
    });
    return session.url!;
  },

  async confirm(sessionId) {
    const s = await stripe().checkout.sessions.retrieve(sessionId, { expand: ["subscription"] });
    if (s.subscription && typeof s.subscription !== "string") await syncSubscription(s.subscription);
  },

  async change(tier) {
    const { sub, profile } = await me();
    if (!sub) throw new Error("no subscription");
    const s = await stripe().subscriptions.retrieve(sub.id);
    const coupon = foundingCoupon();
    const half = !!profile.founding_number && tier === "founder" && coupon;
    await mutate(sub.id, {
      items: [{ id: s.items.data[0].id, price: priceId(tier) }],
      discounts: half ? [{ coupon: coupon! }] : "",
      proration_behavior: "create_prorations",
      cancel_at_period_end: false,
      // a founding member leaving the free builder months for founder starts paying now
      // studio is paid from day one, so a trial ends when you switch to it
      ...(((sub.founding && sub.tier === "builder" && tier !== "builder") || tier === "studio") && s.status === "trialing" ? { trial_end: "now" as const } : {}),
      metadata: { ...s.metadata, tier },
    });
  },

  async cancel() {
    const { sub } = await me();
    if (sub) await mutate(sub.id, { cancel_at_period_end: true });
  },

  async resume() {
    const { sub } = await me();
    if (sub) await mutate(sub.id, { cancel_at_period_end: false });
  },

  async portal(kind: PortalKind, returnUrl: string) {
    const ctx = await me();
    const customer = await ensureCustomer(ctx);
    const flow: Stripe.BillingPortal.SessionCreateParams.FlowData | undefined =
      kind === "card" ? { type: "payment_method_update" } : undefined;
    const s = await stripe().billingPortal.sessions.create({ customer, return_url: returnUrl, ...(flow ? { flow_data: flow } : {}) });
    return s.url;
  },
};
