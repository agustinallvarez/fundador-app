import "server-only";
import { headers } from "next/headers";

/** True when the request comes from the Capacitor iOS/Android shell (see appendUserAgent). */
export async function isNativeApp() {
  return ((await headers()).get("user-agent") ?? "").includes("FundadorApp/");
}

/**
 * App Store / Play rules: digital subscriptions sold inside the app must use their billing.
 * We sell on the web (Stripe) only, so the native shell never shows a checkout.
 * Linking out to the web purchase is allowed only in some storefronts (e.g. US App Store since 2025);
 * flip NATIVE_EXTERNAL_PURCHASE_LINK=1 per build once that's confirmed for the target countries.
 */
export const nativeCanLinkToWebCheckout = process.env.NATIVE_EXTERNAL_PURCHASE_LINK === "1";
