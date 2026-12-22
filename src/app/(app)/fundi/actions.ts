"use server";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/data";
import { aiConsent, saveAiConsent } from "@/lib/ai-consent";
import { isDemo } from "@/lib/env";
import { canInterview, CAPS, projectFundi } from "@/lib/fundi/access";
import { draftRoadmapAI, interviewNext } from "@/lib/fundi/ai";
import { addDays, DEFAULT_WEEKS, firstName, isoDate, skillsOf } from "@/lib/fundi/engine";
import { runTick } from "@/lib/fundi/runner";
import { fundiDb } from "@/lib/fundi/store";
import type { Milestone, SlipOption, TaskChange } from "@/lib/fundi/types";

async function context(ideaId: string) {
  const [viewer, project] = await Promise.all([db.viewer(), fundiDb.project(ideaId)]);
  if (!viewer || !project) throw new Error("not a member");
  return { viewer, project, access: projectFundi(project.leader, viewer.plan) };
}

function refresh(slug?: string) {
  revalidatePath("/fundi", "layout");
  if (slug) revalidatePath(`/projects/${slug}`, "layout");
}

/**
 * The team answers fundi: approve a plan, pick a slip option, answer a follow-up or
 * apply a proposed change. Changes are applied to tasks, then fundi tells
 * the team what changed in the chat (the change, never the reason).
 */
export async function answerFundi(eventId: string, choice?: string) {
  const event = await fundiDb.event(eventId);
  if (!event?.ideaId || !event.needsAction) return;
  const { viewer, project, access } = await context(event.ideaId);
  const payload = event.payload ?? {};
  const me = firstName(viewer);
  let changes: TaskChange[] = [];
  let note: string | null = null;

  if (event.kind === "slip") {
    if (!CAPS[access.level].applyChanges) return;
    const opt = (payload.options as SlipOption[] | undefined)?.find((o) => o.id === choice);
    if (!opt) return;
    changes = opt.changes ?? [];
    note = `${me} picked: ${opt.title}. ${opt.body}`;
  } else if (event.kind === "plan" || event.kind === "answer") {
    if (!CAPS[access.level].applyChanges) return;
    changes = (payload.changes as TaskChange[] | undefined) ?? [];
    note = event.kind === "plan" ? `${event.title ?? "the week plan"} approved by ${me}.` : `${me} applied: ${(payload.summary as string) ?? "a change"}.`;
  } else if (event.kind === "follow_up" && typeof payload.taskId === "string") {
    const task = project.tasks.find((t) => t.id === payload.taskId);
    const today = isoDate(new Date());
    if (task && choice === "today") changes = [{ op: "move", taskId: task.id, toDue: today }];
    if (task && choice === "tomorrow") changes = [{ op: "move", taskId: task.id, toDue: addDays(today, 1) }];
    if (task && choice === "help") note = `${me} could use a hand with ${task.title}. anyone free for an hour?`;
    else if (task) note = `${task.title} is now due ${choice === "today" ? "today" : "tomorrow"}.`;
  }
  if (changes.length) await fundiDb.applyChanges(project.idea.id, changes);
  if (note) await fundiDb.say(project.idea.id, note);
  await fundiDb.resolve(eventId, choice);
  refresh(project.idea.slug);
}

export async function dismissFundi(eventId: string) {
  await fundiDb.resolve(eventId, "dismissed");
  refresh();
}

const settingsSchema = z.object({ mondayPlan: z.boolean(), fridayRecap: z.boolean(), checkinsInChat: z.boolean() });
export async function saveFundiSettings(ideaId: string, input: z.infer<typeof settingsSchema>) {
  const { viewer, project } = await context(ideaId);
  if (project.idea.owner.id !== viewer.id) return { ok: false as const };
  await fundiDb.saveSettings(ideaId, settingsSchema.parse(input));
  refresh(project.idea.slug);
  return { ok: true as const };
}

// ───────────── onboarding interview (founder drafts the 12-week plan for their idea)
export async function startInterview(slug: string, allowAi?: boolean) {
  if (allowAi !== undefined) await saveAiConsent(allowAi === true);
  const viewer = await db.viewer();
  const project = await fundiDb.projectBySlug(slug);
  if (!viewer || !project || project.idea.owner.id !== viewer.id) redirect("/fundi");
  if (!canInterview(viewer.plan)) redirect("/plans?for=fundi");
  const existing = await fundiDb.interview(project.idea.id);
  if (!existing?.turns.length) {
    const first = await interviewNext(project.idea, [], false);
    await fundiDb.saveInterview(project.idea.id, [{ role: "fundi", text: first.question }], false);
  }
  revalidatePath(`/fundi/interview/${slug}`);
}

export async function answerInterview(slug: string, text: string) {
  const answer = z.string().trim().min(1).max(800).parse(text);
  const viewer = await db.viewer();
  const project = await fundiDb.projectBySlug(slug);
  if (!viewer || !project || project.idea.owner.id !== viewer.id || !canInterview(viewer.plan)) return { ok: false as const };
  const iv = await fundiDb.interview(project.idea.id);
  if (iv?.doneAt) return { ok: true as const, done: true };
  const turns = [...(iv?.turns ?? []), { role: "you" as const, text: answer }];
  const allowed = (await aiConsent()) === true;
  const next = await interviewNext(project.idea, turns, allowed);
  if (next.done) {
    const weeks = DEFAULT_WEEKS; // 12 build weeks; demo day follows (season module)
    const milestones = await draftRoadmapAI(project.idea, skillsOf(project).length ? skillsOf(project) : project.idea.spots.map((s) => s.skill), turns, weeks, allowed);
    turns.push({ role: "fundi", text: `thanks. here's your ${weeks}-week plan. change anything, then approve it.` });
    await fundiDb.saveRoadmap(project.idea.id, milestones, weeks, false);
    await fundiDb.saveInterview(project.idea.id, turns, true);
  } else {
    turns.push({ role: "fundi", text: next.question, ...(next.help ? { help: true } : {}) });
    await fundiDb.saveInterview(project.idea.id, turns, false);
  }
  revalidatePath(`/fundi/interview/${slug}`);
  return { ok: true as const, done: next.done };
}

const milestoneSchema = z.object({ week: z.number().int().min(1).max(12), title: z.string().trim().min(2).max(48), outcome: z.string().trim().max(120), owners: z.array(z.string()) });
export async function approveRoadmap(slug: string, milestones: Milestone[]) {
  const viewer = await db.viewer();
  const project = await fundiDb.projectBySlug(slug);
  if (!viewer || !project || project.idea.owner.id !== viewer.id) return;
  const clean = z.array(milestoneSchema).min(4).max(12).parse(milestones) as Milestone[];
  await fundiDb.saveRoadmap(project.idea.id, clean, clean.length, true);
  await fundiDb.say(project.idea.id, `the ${clean.length}-week plan is ready. week 1: ${clean[0].title}. i'll draft each week on monday.`);
  refresh(slug);
  redirect(`/fundi/roadmap/${slug}?approved=1`);
}

// ───────────── demo helpers
/** Demo only: run the daily (or friday) tick right now so the feed fills up. */
export async function runFundiNow(job: "daily" | "friday") {
  if (!isDemo) return;
  await runTick(job, new Date(), { forceMonday: true });
  refresh();
}
/** Demo only: simulate the leader's plan (founder → full, none → paused). */
export async function setDemoLeaderPlan(plan: "founder" | "none") {
  if (!isDemo) return;
  (await cookies()).set("fundador_demo_leader_plan", plan, { path: "/", maxAge: 60 * 60 * 24 * 30 });
  refresh();
}
