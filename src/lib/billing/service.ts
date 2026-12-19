import type { PaidTier } from "../plans";
import type { Billing } from "./rules";

export type PortalKind = "card" | "invoices" | "home";

/** Billing reads + writes. Demo flips cookies, live talks to Stripe. */
export interface BillingService {
  /** details = payment method + invoice count (live: extra Stripe calls, only for the billing screen). */
  read(opts?: { details?: boolean }): Promise<Billing>;
  /** Start a plan. Returns where to send the member (Stripe Checkout, or straight on if already subscribed). */
  start(tier: PaidTier, next: string, origin: string): Promise<string>;
  /** Back from Checkout: sync without waiting for the webhook. */
  confirm(sessionId: string): Promise<void>;
  change(tier: PaidTier): Promise<void>;
  cancel(): Promise<void>;
  resume(): Promise<void>;
  portal(kind: PortalKind, returnUrl: string): Promise<string>;
}
