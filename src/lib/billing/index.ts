import "server-only";
import { isDemo } from "../env";
import { demoBilling } from "./demo";
import { liveBilling } from "./live";
import type { BillingService } from "./service";

/** Payments module entry point. Demo (no Supabase) or Stripe + Supabase. */
export const billing: BillingService = isDemo ? demoBilling : liveBilling;
export * from "./rules";
export type { BillingService, PortalKind } from "./service";
