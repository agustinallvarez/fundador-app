import { NextResponse, type NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { afterCheckout } from "@/lib/billing/after-checkout";

// Stripe Checkout success_url. Syncs right away (no waiting on the webhook), then routes on.
export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const nextParam = url.searchParams.get("next") ?? "/discover";
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/discover";
  const to = await afterCheckout({ tier: url.searchParams.get("tier"), next, sessionId: url.searchParams.get("session_id") });
  revalidatePath("/", "layout");
  return NextResponse.redirect(new URL(to, url.origin), 303);
}
