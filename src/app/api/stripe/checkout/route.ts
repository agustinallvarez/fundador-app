import { NextResponse, type NextRequest } from "next/server";
import { billing, isPaidTier } from "@/lib/billing";
import { stripeConfigured } from "@/lib/billing/stripe";
import { isDemo } from "@/lib/env";
import { canChoose } from "@/lib/studio";

// GET /api/stripe/checkout?tier=builder&next=/discover
// Link-friendly entry (emails, the web). The app itself uses the startPlan server action.
export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const tier = url.searchParams.get("tier");
  const nextParam = url.searchParams.get("next") ?? "/discover";
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/discover";
  if (!isPaidTier(tier)) return NextResponse.redirect(new URL("/plans", url.origin));
  if (!isDemo && !stripeConfigured()) return NextResponse.json({ error: "stripe not configured" }, { status: 501 });
  try {
    if (!(await canChoose(tier))) return NextResponse.redirect(new URL("/plans?error=studio", url.origin), 303);
    const to = await billing.start(tier, next, url.origin);
    return NextResponse.redirect(new URL(to, url.origin), 303);
  } catch {
    return NextResponse.redirect(new URL("/signin", url.origin));
  }
}
