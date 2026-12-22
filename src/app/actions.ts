"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/data";
import { isDemo } from "@/lib/env";
import { isObjectionable } from "@/lib/moderation";
import { HOURS, SKILLS, type PlanTier } from "@/lib/types";
import { startPlan } from "./(app)/billing/actions";

const skill = z.enum(SKILLS);

export async function saveOnboarding(input: { name?: string; skills: string[]; hours: string; city: string }) {
  const parsed = z.object({ name: z.string().trim().max(60).optional(), skills: z.array(skill).min(1).max(2), hours: z.enum(HOURS), city: z.string().trim().max(80) }).parse(input);
  if (isObjectionable(parsed.name, parsed.city)) throw new Error("name not allowed");
  await db.saveOnboarding(parsed);
}

/** Edit profile (name, city, time, skills). */
export async function updateProfile(form: FormData) {
  const parsed = z.object({
    name: z.string().trim().min(1).max(60), city: z.string().trim().max(80), hours: z.enum(HOURS),
    skills: z.array(skill).min(1).max(2),
  }).safeParse({ name: form.get("name"), city: form.get("city") ?? "", hours: form.get("hours"), skills: form.getAll("skills") });
  if (!parsed.success) redirect(`/profile/edit?error=${String(parsed.error.issues[0]?.path[0] ?? "form")}`);
  if (isObjectionable(parsed.data.name, parsed.data.city)) redirect("/profile/edit?error=blocked");
  await db.saveOnboarding(parsed.data);
  revalidatePath("/", "layout");
  redirect("/profile?saved=1");
}

export async function joinIdea(slug: string, skillName: string) {
  const res = await db.joinIdea(slug, skill.parse(skillName));
  if (!res.ok) {
    if (res.reason === "plan_required") redirect(`/plans?for=join&idea=${slug}&skill=${skillName}`);
    return res;
  }
  revalidatePath("/", "layout");
  redirect(res.requested ? `/discover/${slug}/joined?requested=1` : `/discover/${slug}/joined`);
}

export async function postIdea(form: FormData) {
  const parsed = z.object({
    title: z.string().min(2).max(40),
    pitch: z.string().min(10).max(160),
    city: z.string().max(60).optional().transform((v) => v || null),
    spots: z.array(skill).min(1).max(3),
  }).safeParse({ title: form.get("title"), pitch: form.get("pitch"), city: form.get("city"), spots: form.getAll("spots") });
  if (!parsed.success) redirect(`/post?error=${String(parsed.error.issues[0]?.path[0] ?? "form")}`);
  const input = parsed.data;
  if (isObjectionable(input.title, input.pitch, input.city)) redirect("/post?error=blocked");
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
  if (!text) return { ok: true as const };
  if (isObjectionable(text)) return { ok: false as const };
  await db.postMessage(ideaId, text);
  revalidatePath(path);
  return { ok: true as const };
}

export async function sendCheckin(form: FormData) {
  const input = z.object({
    ideaId: z.string(), slug: z.string(), week: z.coerce.number().int().min(1).max(16),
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

/** Start a plan from any paywall. Owned by the payments module (src/lib/billing). */
export async function startTrial(tier: Exclude<PlanTier, "none">, next: string) {
  await startPlan(tier, next);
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
