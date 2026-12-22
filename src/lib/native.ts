import "server-only";
import { headers } from "next/headers";

/**
 * True when the request comes from the Capacitor iOS/Android shell (see appendUserAgent).
 * Store rules: inside the shell, plans are sold with the store's own purchase, never with Stripe and
 * without mentioning the web (iPhone: plans/apple-plans.tsx). A plan bought on the web works here too.
 */
export async function isNativeApp() {
  return ((await headers()).get("user-agent") ?? "").includes("FundadorApp/");
}
