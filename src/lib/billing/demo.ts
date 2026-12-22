import "server-only";
import { cookies } from "next/headers";
import * as seed from "../demo/seed";
import type { PaidTier } from "../plans";
import { addDays, addMonths, checkoutTerms, effectiveTier, FOUNDING_FREE_MONTHS, GRACE_DAYS, monthlyFor, type Billing, type BillingStatus } from "./rules";
import type { BillingService } from "./service";
import { afterCheckout } from "./after-checkout";

// Demo billing lives in a cookie so every screen of Figma 13 + 20 can be clicked
// through without Stripe. The plan cookie (read by demo.viewer) is kept in sync.
const STATE = "fundador_demo_billing";
const PLAN = "fundador_demo_plan";
const MAX_AGE = 60 * 60 * 24 * 30;

interface State {
  tier: PaidTier | null;
  status: BillingStatus;
  trialEndsAt: string | null;
  periodEnd: string | null;
  cancelAt: string | null;
  graceUntil: string | null;
  trialUsed: boolean;
  founding: boolean; // subscribed with founding terms
  /** demo viewer is founding #37 in the seed; off by default so the regular 7-day paywall shows */
  member100: boolean;
}
const EMPTY: State = { tier: null, status: "none", trialEndsAt: null, periodEnd: null, cancelAt: null, graceUntil: null, trialUsed: false, founding: false, member100: false };

async function load(): Promise<State> {
  const jar = await cookies();
  try {
    const raw = jar.get(STATE)?.value;
    if (raw) return { ...EMPTY, ...JSON.parse(raw) };
  } catch { /* bad cookie: start over */ }
  // older demo sessions only had the plan cookie
  const plan = jar.get(PLAN)?.value;
  if (plan === "builder" || plan === "founder" || plan === "studio") {
    const end = addDays(Date.now(), 7).toISOString();
    return { ...EMPTY, tier: plan, status: "trialing", trialEndsAt: end, periodEnd: end, trialUsed: true };
  }
  return EMPTY;
}
async function save(s: State) {
  const jar = await cookies();
  jar.set(STATE, JSON.stringify(s), { path: "/", maxAge: MAX_AGE });
  jar.set(PLAN, effectiveTier(s), { path: "/", maxAge: MAX_AGE });
}

const foundingNumber = seed.viewer.foundingNumber;

export const demoBilling: BillingService = {
  async read(): Promise<Billing> {
    const s = await load();
    const halfFounder = s.founding && s.tier === "founder";
    return {
      tier: effectiveTier(s), subscribedTier: s.tier, provider: s.tier ? "stripe" : null, status: s.status, trialEndsAt: s.trialEndsAt, periodEnd: s.periodEnd,
      cancelAt: s.cancelAt, graceUntil: s.graceUntil, trialUsed: s.trialUsed,
      founding: foundingNumber && s.member100
        ? { number: foundingNumber, phase: !s.founding ? null : halfFounder ? "half_founder" : s.status === "trialing" ? "free_builder" : "builder", freeUntil: s.founding && s.tier === "builder" ? s.trialEndsAt : null }
        : null,
      paymentMethod: s.tier ? "visa ··· 4242" : null,
      invoices: s.status === "active" || s.status === "past_due" ? 3 : 0,
      email: "marta@ribeiro.studio",
      monthly: s.tier ? monthlyFor(s.tier, halfFounder) : 0,
      testMode: true,
    };
  },

  async start(tier, next) {
    const s = await load();
    if (s.tier && s.status !== "canceled") {
      await this.change(tier);
      return next;
    }
    const founding = !!foundingNumber && s.member100;
    const t = checkoutTerms(tier, { founding, trialUsed: s.trialUsed });
    const end = (t.trialEnd ?? addMonths(Date.now(), 1)).toISOString();
    await save({ ...EMPTY, tier, status: t.trialEnd ? "trialing" : "active", trialEndsAt: t.trialEnd?.toISOString() ?? null, periodEnd: end, trialUsed: s.trialUsed || !!t.trialEnd, founding, member100: s.member100 });
    return afterCheckout({ tier, next });
  },

  async confirm() {},

  async change(tier) {
    const s = await load();
    if (!s.tier) return;
    const leavingFreeMonths = ((s.founding && s.tier === "builder" && tier !== "builder") || tier === "studio") && s.status === "trialing";
    await save({
      ...s, tier, cancelAt: null,
      ...(leavingFreeMonths ? { status: "active", trialEndsAt: null, periodEnd: addMonths(Date.now(), 1).toISOString() } : {}),
    });
  },

  async cancel() {
    const s = await load();
    await save({ ...s, cancelAt: s.periodEnd });
  },

  async resume() {
    const s = await load();
    await save({ ...s, cancelAt: null });
  },

  async portal(_kind, returnUrl) {
    // no stripe in demo: "fixing the card" clears the failed payment
    const s = await load();
    if (s.status === "past_due") await save({ ...s, status: "active", graceUntil: null, periodEnd: addMonths(Date.now(), 1).toISOString() });
    return returnUrl;
  },
};

/** Demo only: jump to any billing state to review the screens. */
export const DEMO_SCENARIOS = ["no plan", "no plan · founding 100", "trial", "trial ends soon", "active", "payment failed", "grace over", "canceling", "founding free", "founding ends soon", "founding 50%"] as const;
export type DemoScenario = (typeof DEMO_SCENARIOS)[number];

export async function setDemoScenario(name: DemoScenario) {
  const now = Date.now();
  const d = (n: number) => addDays(now, n).toISOString();
  const trial = (tier: PaidTier, left: number): State => ({ ...EMPTY, tier, status: "trialing", trialEndsAt: d(left), periodEnd: d(left), trialUsed: true });
  const active = (tier: PaidTier): State => ({ ...EMPTY, tier, status: "active", periodEnd: d(24), trialUsed: true });
  const map: Record<DemoScenario, State> = {
    "no plan": EMPTY,
    "no plan · founding 100": { ...EMPTY, member100: true },
    trial: trial("founder", 7),
    "trial ends soon": trial("founder", 2),
    active: active("founder"),
    "payment failed": { ...active("founder"), status: "past_due", periodEnd: d(GRACE_DAYS), graceUntil: d(GRACE_DAYS) },
    "grace over": { ...active("founder"), status: "past_due", graceUntil: d(-1) },
    canceling: { ...active("founder"), cancelAt: d(24) },
    "founding free": { ...trial("builder", FOUNDING_FREE_MONTHS * 30 - 5), founding: true, member100: true },
    "founding ends soon": { ...trial("builder", 2), founding: true, member100: true },
    "founding 50%": { ...active("founder"), founding: true, member100: true },
  };
  await save(map[name]);
}
