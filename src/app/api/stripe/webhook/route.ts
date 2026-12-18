import { NextResponse, type NextRequest } from "next/server";
import Stripe from "stripe";
import { createServiceClient } from "@/lib/supabase/server";

// Keeps subscriptions + profiles.plan in sync with Stripe.
export async function POST(req: NextRequest) {
  if (!process.env.STRIPE_SECRET_KEY || !process.env.STRIPE_WEBHOOK_SECRET) return NextResponse.json({ error: "not configured" }, { status: 501 });
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(await req.text(), req.headers.get("stripe-signature")!, process.env.STRIPE_WEBHOOK_SECRET);
  } catch {
    return NextResponse.json({ error: "bad signature" }, { status: 400 });
  }
  if (event.type.startsWith("customer.subscription.")) {
    const sub = event.data.object as Stripe.Subscription;
    const userId = sub.metadata.user_id;
    const tier = sub.metadata.tier;
    if (userId && tier) {
      const sb = createServiceClient();
      const live = ["trialing", "active", "past_due"].includes(sub.status);
      await sb.from("subscriptions").upsert({
        id: sub.id, user_id: userId, tier, status: sub.status === "unpaid" ? "past_due" : sub.status,
        trial_ends_at: sub.trial_end ? new Date(sub.trial_end * 1000).toISOString() : null,
        stripe_customer_id: typeof sub.customer === "string" ? sub.customer : sub.customer.id,
      });
      await sb.from("profiles").update({ plan: live ? tier : "none" }).eq("id", userId);
    }
  }
  return NextResponse.json({ received: true });
}
