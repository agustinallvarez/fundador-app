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
import { canChoose, DEMO_STUDIO_COOKIE } from "@/lib/studio";
import { cookies } from "next/headers";

const tier = z.enum(["builder", "founder", "studio"]);
const safe = (next: string) => (next.startsWith("/") && !next.startsWith("//") ? next : "/discover");

async function origin() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  return host ? `${h.get("x-forwarded-proto") ?? "https"}://${host}` : SITE_URL;
}
async function needStripe() {
  if (await isNativeApp()) redirect("/plans"); // store apps sell with the store's own purchase
  if ((await billing.read()).provider === "apple") redirect("/billing"); // apple owns this plan: no second one on top
  if (!isDemo && !stripeConfigured()) redirect("/plans?error=stripe");
}

/** Start a plan (trial, founding terms) or switch if already subscribed. */
export async function startPlan(t: string, next: string) {
  await needStripe();
  const pick = tier.parse(t);
  if (!(await canChoose(pick))) redirect("/plans?error=studio");
  const url = await billing.start(pick, safe(next), await origin());
  revalidatePath("/", "layout");
  redirect(url);
}

export async function changePlan(t: string, next = "/billing") {
  await needStripe();
  const pick = tier.parse(t);
  if (!(await canChoose(pick))) redirect("/plans?for=change&error=studio");
  await billing.change(pick);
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

/** Demo only: see studio locked (no finished project) or unlocked (marta's "sunday" made it to demo day). */
export async function demoStudio(state: "locked" | "unlocked") {
  if (!isDemo) return;
  const jar = await cookies();
  if (state === "locked") jar.set(DEMO_STUDIO_COOKIE, "locked", { path: "/", maxAge: 60 * 60 * 24 * 30 });
  else jar.delete(DEMO_STUDIO_COOKIE);
  revalidatePath("/", "layout");
}

export async function demoScenario(name: string) {
  if (!isDemo) return;
  await setDemoScenario(z.enum(DEMO_SCENARIOS).parse(name));
  revalidatePath("/", "layout");
}
