import { NextResponse, type NextRequest } from "next/server";
import Stripe from "stripe";
import { createServiceClient } from "@/lib/supabase/server";
import { syncSubscription } from "@/lib/billing/live";
import { stripe } from "@/lib/billing/stripe";
import { GRACE_DAYS, shortDate, addDays } from "@/lib/billing/rules";

// Stripe → Supabase. Subscribe the endpoint to:
// checkout.session.completed, customer.subscription.{created,updated,deleted,trial_will_end},
// invoice.paid, invoice.payment_failed
export async function POST(req: NextRequest) {
  if (!process.env.STRIPE_SECRET_KEY || !process.env.STRIPE_WEBHOOK_SECRET) return NextResponse.json({ error: "not configured" }, { status: 501 });
  let event: Stripe.Event;
  try {
    // Async + Web Crypto: the sync version needs Node's crypto and fails on Cloudflare Workers.
    event = await stripe().webhooks.constructEventAsync(
      await req.text(), req.headers.get("stripe-signature") ?? "", process.env.STRIPE_WEBHOOK_SECRET,
      undefined, Stripe.createSubtleCryptoProvider(),
    );
  } catch {
    return NextResponse.json({ error: "bad signature" }, { status: 400 });
  }

  const sb = createServiceClient();
  const { error: dup } = await sb.from("stripe_events").insert({ id: event.id, type: event.type });
  if (dup) return NextResponse.json({ received: true, duplicate: true });

  try {
    await handle(event, sb);
  } catch (e) {
    await sb.from("stripe_events").delete().eq("id", event.id); // let Stripe retry
    console.error("stripe webhook", event.type, e);
    return NextResponse.json({ error: "handler failed" }, { status: 500 });
  }
  return NextResponse.json({ received: true });
}

type Sb = ReturnType<typeof createServiceClient>;

function invoiceSubscription(inv: Stripe.Invoice) {
  const s = inv.parent?.subscription_details?.subscription;
  return typeof s === "string" ? s : s?.id ?? null;
}

async function notify(sb: Sb, userId: string, title: string, body: string, href: string) {
  await sb.from("notifications").insert({ user_id: userId, kind: "system", title, body, href });
}

async function handle(event: Stripe.Event, sb: Sb) {
  switch (event.type) {
    case "checkout.session.completed": {
      const s = event.data.object;
      if (typeof s.subscription === "string") await syncSubscription(await stripe().subscriptions.retrieve(s.subscription));
      return;
    }
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted":
      await syncSubscription(event.data.object);
      return;

    case "customer.subscription.trial_will_end": {
      // re-read: Stripe also sends this when a trial is ended early (upgrade from the free months)
      const sub = await stripe().subscriptions.retrieve(event.data.object.id);
      const r = await syncSubscription(sub);
      if (!r || sub.status !== "trialing" || !sub.trial_end) return;
      const founding = sub.metadata.founding === "true" && r.tier === "builder";
      await notify(sb, r.userId,
        founding ? `your 3 free months end ${shortDate(new Date(sub.trial_end! * 1000))}` : `your trial ends ${shortDate(new Date(sub.trial_end! * 1000))}`,
        founding ? "keep founder at 50% for life, or stay on builder." : "keep your plan, or pick another one.",
        founding ? "/billing/founding" : "/billing/trial-ending");
      return;
    }

    case "invoice.payment_failed": {
      const id = invoiceSubscription(event.data.object);
      if (!id) return;
      const r = await syncSubscription(await stripe().subscriptions.retrieve(id), { paymentFailed: true });
      if (r && event.data.object.attempt_count <= 1) {
        await notify(sb, r.userId, "your payment didn't go through", `update your card within ${GRACE_DAYS} days. your team keeps working until ${shortDate(addDays(Date.now(), GRACE_DAYS))}.`, "/billing/payment-failed");
      }
      return;
    }
    case "invoice.paid": {
      const id = invoiceSubscription(event.data.object);
      if (id) await syncSubscription(await stripe().subscriptions.retrieve(id), { paid: true });
      return;
    }
  }
}
