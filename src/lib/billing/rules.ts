import { FOUNDING_PRICE, PLANS, TRIAL_DAYS, type PaidTier } from "../plans";
import type { PlanTier } from "../types";

// Billing rules shared by UI, demo and Stripe code (decided by Agustin 2026-12-18).
export const GRACE_DAYS = 3; // payment failed: the team keeps working 3 days
export const REMIND_DAYS_BEFORE = 2; // "we remind you, 2 days before"
export const FOUNDING_FREE_MONTHS = 3; // founding 100: 3 months of builder free

export type BillingStatus = "none" | "trialing" | "active" | "past_due" | "canceled";
export type FoundingPhase = "free_builder" | "half_founder" | "builder";

export interface Billing {
  /** What the member can use right now (grace included). Same value as profile.plan. */
  tier: PlanTier;
  /** What they're subscribed to, even when access is off (past grace). */
  subscribedTier: PaidTier | null;
  /** who charges them: Stripe on the web, Apple on iPhone */
  provider: "stripe" | "apple" | null;
  status: BillingStatus;
  trialEndsAt: string | null;
  /** Next charge, or when access ends if cancelAt is set. */
  periodEnd: string | null;
  cancelAt: string | null;
  graceUntil: string | null;
  founding: { number: number; phase: FoundingPhase | null; freeUntil: string | null } | null;
  trialUsed: boolean;
  paymentMethod: string | null;
  invoices: number;
  email: string | null;
  /** What the next charge will be per month, discounts applied. */
  monthly: number;
  /** Stripe test keys (or demo): show a small "test mode" tag. */
  testMode: boolean;
}

export const NO_BILLING: Billing = {
  tier: "none", subscribedTier: null, provider: null, status: "none", trialEndsAt: null, periodEnd: null, cancelAt: null, graceUntil: null,
  founding: null, trialUsed: false, paymentMethod: null, invoices: 0, email: null, monthly: 0, testMode: true,
};

const DAY = 864e5;
export const addDays = (d: Date | number, n: number) => new Date(+d + n * DAY);
export function addMonths(d: Date | number, n: number) {
  const x = new Date(d);
  x.setMonth(x.getMonth() + n);
  return x;
}
export const daysLeft = (iso: string | null, now = Date.now()) => (iso ? Math.max(0, Math.ceil((+new Date(iso) - now) / DAY)) : 0);

/** "dec 24" */
export const shortDate = (iso: string | Date | null) =>
  iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).toLowerCase() : "";
/** "friday" */
export const weekday = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("en-GB", { weekday: "long", timeZone: "UTC" }).toLowerCase() : "");

/** Access rule: trialing/active always; past_due only inside the 3-day grace. */
export function effectiveTier(sub: { tier: PaidTier | null; status: BillingStatus; graceUntil: string | null }, now = Date.now()): PlanTier {
  if (!sub.tier) return "none";
  if (sub.status === "trialing" || sub.status === "active") return sub.tier;
  if (sub.status === "past_due" && sub.graceUntil && +new Date(sub.graceUntil) > now) return sub.tier;
  return "none";
}

/** Monthly price for a tier, with the founding 50% on founder. */
export function monthlyFor(tier: PaidTier, founding: boolean) {
  return founding && tier === "founder" ? FOUNDING_PRICE : PLANS[tier].price;
}

/**
 * What a checkout gives: founding members get builder free for 3 months,
 * and founder at 50% for life (7-day trial). Everyone else: 7-day trial, once.
 */
export function checkoutTerms(tier: PaidTier, opts: { founding: boolean; trialUsed: boolean }, now = new Date()) {
  if (opts.founding && tier === "builder") {
    return { trialEnd: addMonths(now, FOUNDING_FREE_MONTHS), halfFounder: false, monthly: PLANS.builder.price, freeLabel: `${FOUNDING_FREE_MONTHS} months free` };
  }
  // studio is earned by finishing a project and paid from day one: no trial
  const trialEnd = opts.trialUsed || tier === "studio" ? null : addDays(now, TRIAL_DAYS);
  return { trialEnd, halfFounder: opts.founding && tier === "founder", monthly: monthlyFor(tier, opts.founding), freeLabel: trialEnd ? `${TRIAL_DAYS} days free` : null };
}

export const isPaidTier = (t: string | null | undefined): t is PaidTier => t === "builder" || t === "founder" || t === "studio";

/** "$9", "$14.50" */
export const money = (n: number) => `$${Number.isInteger(n) ? n : n.toFixed(2)}`;
