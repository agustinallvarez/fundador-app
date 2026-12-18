"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/data";
import { isDemo } from "@/lib/env";
import { HOURS, SKILLS, type PlanTier } from "@/lib/types";

const skill = z.enum(SKILLS);

export async function saveOnboarding(input: { skills: string[]; hours: string; city: string }) {
  const parsed = z.object({ skills: z.array(skill).min(1).max(2), hours: z.enum(HOURS), city: z.string().max(80) }).parse(input);
  await db.saveOnboarding(parsed);
}

export async function joinIdea(slug: string, skillName: string) {
  const res = await db.joinIdea(slug, skill.parse(skillName));
  if (!res.ok) {
    if (res.reason === "plan_required") redirect(`/plans?for=join&idea=${slug}&skill=${skillName}`);
    return res;
  }
  revalidatePath("/", "layout");
  redirect(`/discover/${slug}/joined`);
}

export async function postIdea(form: FormData) {
  const input = z.object({
    title: z.string().min(2).max(40),
    pitch: z.string().min(10).max(160),
    city: z.string().max(60).optional().transform((v) => v || null),
    spots: z.array(skill).min(1).max(3),
  }).parse({ title: form.get("title"), pitch: form.get("pitch"), city: form.get("city"), spots: form.getAll("spots") });
  const res = await db.postIdea(input);
  if (!res.ok) redirect("/plans?for=post");
  revalidatePath("/", "layout");
  // fundi drafts the 12 weeks right after posting (fundi module, onboarding interview)
  redirect(`/fundi/interview/${res.slug}`);
}

export async function toggleTask(taskId: string, done: boolean, path: string) {
  await db.setTaskDone(taskId, done);
  revalidatePath(path);
}

export async function sendMessage(ideaId: string, body: string, path: string) {
  const text = body.trim().slice(0, 2000);
  if (!text) return;
  await db.postMessage(ideaId, text);
  if (/@fundi\b/i.test(text)) {
    // fundi answers mentions in the team chat (fundi module)
    const { replyInChat } = await import("@/lib/fundi/chat");
    await replyInChat(ideaId, text);
  }
  revalidatePath(path);
}

export async function sendCheckin(form: FormData) {
  const input = z.object({
    ideaId: z.string(), slug: z.string(), week: z.coerce.number().int().min(1).max(8),
    feeling: z.enum(["heavy", "ok", "good", "great"]), stuck: z.string().max(500).default(""),
  }).parse(Object.fromEntries(form));
  await db.submitCheckin(input);
  redirect(`/projects/${input.slug}?checkin=sent`);
}

export async function resolveFundi(eventId: string, choice?: string) {
  await db.resolveFundi(eventId, choice);
  revalidatePath("/fundi");
}

export async function markInboxRead() {
  await db.markAllRead();
  revalidatePath("/", "layout");
}

/**
 * Start a 7-day trial. Demo: flips a cookie. Live: creates a Stripe Checkout
 * session (owned by the payments module, see /src/app/api/stripe).
 */
export async function startTrial(tier: Exclude<PlanTier, "none">, next: string) {
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/discover";
  if (isDemo) {
    await db.setPlan!(tier);
    revalidatePath("/", "layout");
    redirect(safeNext);
  }
  redirect(`/api/stripe/checkout?tier=${tier}&next=${encodeURIComponent(safeNext)}`);
}

export async function signOut() {
  if (isDemo) {
    await db.setPlan!("none");
    redirect("/welcome");
  }
  const { createClient } = await import("@/lib/supabase/server");
  await (await createClient()).auth.signOut();
  redirect("/welcome");
}
