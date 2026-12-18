import { NextResponse, type NextRequest } from "next/server";
import Stripe from "stripe";
import { createClient } from "@/lib/supabase/server";
import { TRIAL_DAYS } from "@/lib/plans";

// Creates a Stripe Checkout session with a 7-day trial. Prices come from env:
// STRIPE_PRICE_BUILDER / STRIPE_PRICE_FOUNDER / STRIPE_PRICE_STUDIO (+ STRIPE_COUPON_FOUNDING).
// Payments module: customer portal, founding-100 coupon logic, proration.
export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const tier = url.searchParams.get("tier") as "builder" | "founder" | "studio" | null;
  const nextParam = url.searchParams.get("next") ?? "/discover";
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/discover";
  const price = tier && process.env[`STRIPE_PRICE_${tier.toUpperCase()}`];
  if (!process.env.STRIPE_SECRET_KEY || !price) return NextResponse.json({ error: "stripe not configured" }, { status: 501 });

  const sb = await createClient();
  const { data } = await sb.auth.getUser();
  if (!data.user) return NextResponse.redirect(new URL("/signin", url.origin));

  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    line_items: [{ price, quantity: 1 }],
    subscription_data: { trial_period_days: TRIAL_DAYS, metadata: { user_id: data.user.id, tier: tier! } },
    customer_email: data.user.email,
    client_reference_id: data.user.id,
    success_url: `${url.origin}${next}`,
    cancel_url: `${url.origin}/plans`,
  });
  return NextResponse.redirect(session.url!, 303);
}
