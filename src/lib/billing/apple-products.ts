import type { PaidTier } from "../plans";

// App Store subscriptions (one group, 7-day free trial, set up in App Store Connect).
// Studio isn't sold on iPhone yet: Apple lets anyone upgrade inside a group from Settings,
// and studio has to be earned first (src/lib/studio.ts).
export const APPLE_PRODUCTS = {
  builder: "com.thefundador.app.builder.monthly",
  founder: "com.thefundador.app.founder.monthly",
} as const;
export type AppleTier = keyof typeof APPLE_PRODUCTS;

export const tierFromApple = (productId: string | undefined): PaidTier | null =>
  (Object.keys(APPLE_PRODUCTS) as AppleTier[]).find((t) => APPLE_PRODUCTS[t] === productId) ?? null;

/** Apple rows live in `subscriptions` next to Stripe's, with this prefix on the id. */
export const APPLE_ID = "apple:";
export const isAppleSub = (id: string) => id.startsWith(APPLE_ID);
