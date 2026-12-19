"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { billing, type PortalKind } from "@/lib/billing";
import { setDemoScenario, DEMO_SCENARIOS } from "@/lib/billing/demo";
import { stripeConfigured } from "@/lib/billing/stripe";
import { isDemo, SITE_URL } from "@/lib/env";
import { isNativeApp } from "@/lib/native";

const tier = z.enum(["builder", "founder", "studio"]);
const safe = (next: string) => (next.startsWith("/") && !next.startsWith("//") ? next : "/discover");

async function origin() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  return host ? `${h.get("x-forwarded-proto") ?? "https"}://${host}` : SITE_URL;
}
async function needStripe() {
  if (await isNativeApp()) redirect("/plans"); // store apps: billing only on the web
  if (!isDemo && !stripeConfigured()) redirect("/plans?error=stripe");
}

/** Start a plan (trial, founding terms) or switch if already subscribed. */
export async function startPlan(t: string, next: string) {
  await needStripe();
  const url = await billing.start(tier.parse(t), safe(next), await origin());
  revalidatePath("/", "layout");
  redirect(url);
}

export async function changePlan(t: string, next = "/billing") {
  await needStripe();
  await billing.change(tier.parse(t));
  revalidatePath("/", "layout");
  redirect(safe(next));
}

export async function cancelPlan() {
  await needStripe();
  await billing.cancel();
  revalidatePath("/", "layout");
  redirect("/billing?canceled=1");
}

export async function resumePlan() {
  await needStripe();
  await billing.resume();
  revalidatePath("/", "layout");
  redirect("/billing");
}

export async function openPortal(kind: PortalKind, back = "/billing") {
  await needStripe();
  const url = await billing.portal(kind, `${await origin()}${safe(back)}`);
  revalidatePath("/", "layout");
  redirect(url);
}

export async function demoScenario(name: string) {
  if (!isDemo) return;
  await setDemoScenario(z.enum(DEMO_SCENARIOS).parse(name));
  revalidatePath("/", "layout");
}
