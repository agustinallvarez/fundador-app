"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/data";
import { SKILLS } from "@/lib/types";
import { NEXT_CHOICES, REMOVE_REASONS, REPORT_REASONS, TEAM_PROBLEMS } from "@/lib/projects/types";

// Server actions for the projects module: tasks, leader tools, demo day,
// after demo day and safety. Every write goes through `db`.

const keys = <T extends object>(o: T) => Object.keys(o) as [keyof T & string, ...(keyof T & string)[]];
const slugPath = (slug: string) => `/projects/${slug}`;
const safePath = (p: unknown, fallback: string) => (typeof p === "string" && p.startsWith("/") && !p.startsWith("//") ? p : fallback);

async function asLeader(slug: string) {
  const [idea, viewer] = await Promise.all([db.getIdea(slug), db.viewer()]);
  if (!idea || !viewer || idea.owner.id !== viewer.id) throw new Error("only the leader can do this");
  return idea;
}
async function asMember(slug: string) {
  const [idea, viewer] = await Promise.all([db.getIdea(slug), db.viewer()]);
  if (!idea || !viewer || !idea.members.some((m) => m.user.id === viewer.id)) throw new Error("not on this team");
  return { idea, viewer };
}

// ───────── tasks
export async function createTask(form: FormData) {
  const input = z.object({
    slug: z.string(), week: z.coerce.number().int().min(1).max(16), title: z.string().trim().min(2).max(80),
    ownerId: z.string().optional().transform((v) => v || null), hours: z.coerce.number().min(0.5).max(40),
    dueOn: z.string().optional().transform((v) => v || null), steps: z.string().max(600).default(""),
  }).parse(Object.fromEntries(form));
  const { idea } = await asMember(input.slug);
  await db.createTask({
    ideaId: idea.id, week: input.week, title: input.title, ownerId: input.ownerId, hours: input.hours, dueOn: input.dueOn,
    steps: input.steps.split("\n").map((s) => s.trim()).filter(Boolean).slice(0, 8),
  });
  revalidatePath(slugPath(input.slug), "layout");
  redirect(`${slugPath(input.slug)}/tasks?tab=team`);
}

export async function updateTask(form: FormData) {
  const input = z.object({
    slug: z.string(), taskId: z.string(), title: z.string().trim().min(2).max(80).optional(),
    ownerId: z.string().optional(), week: z.coerce.number().int().min(1).max(16).optional(),
    hours: z.coerce.number().min(0.5).max(40).optional(), dueOn: z.string().optional(),
  }).parse(Object.fromEntries(form));
  await asMember(input.slug);
  await db.updateTask(input.taskId, {
    title: input.title, ownerId: input.ownerId === undefined ? undefined : input.ownerId || null, week: input.week, hours: input.hours,
    dueOn: input.dueOn === undefined ? undefined : input.dueOn || null,
  });
  revalidatePath(slugPath(input.slug), "layout");
}

export async function moveTaskToNextWeek(slug: string, taskId: string, week: number) {
  await asMember(slug);
  await db.updateTask(taskId, { week: Math.min(16, week + 1), status: "todo" });
  revalidatePath(slugPath(slug), "layout");
}

export async function deleteTask(slug: string, taskId: string) {
  await asMember(slug);
  await db.deleteTask(taskId);
  revalidatePath(slugPath(slug), "layout");
}

export async function toggleStep(slug: string, taskId: string, index: number) {
  await asMember(slug);
  await db.toggleStep(taskId, index);
  revalidatePath(slugPath(slug), "layout");
}

export async function addStep(slug: string, taskId: string, title: string) {
  const t = title.trim().slice(0, 80);
  if (!t) return;
  await asMember(slug);
  await db.addStep(taskId, t);
  revalidatePath(slugPath(slug), "layout");
}

// ───────── team + leader tools
export async function removeMember(form: FormData) {
  const input = z.object({ slug: z.string(), userId: z.string(), reason: z.enum(keys(REMOVE_REASONS)) }).parse(Object.fromEntries(form));
  const idea = await asLeader(input.slug);
  await db.removeMember(idea.id, input.userId, input.reason);
  revalidatePath("/", "layout");
  redirect(`${slugPath(input.slug)}/team/spot`);
}

export async function leaveProject(slug: string) {
  const { idea } = await asMember(slug);
  await db.leaveProject(idea.id);
  revalidatePath("/", "layout");
  redirect("/projects");
}

export async function changeRole(slug: string, userId: string, skill: string) {
  const idea = await asLeader(slug);
  await db.changeRole(idea.id, userId, z.enum(SKILLS).parse(skill));
  revalidatePath(slugPath(slug), "layout");
}

export async function inviteFits(slug: string, userIds: string[]) {
  const idea = await asLeader(slug);
  await db.inviteToSpot(idea.id, userIds.slice(0, 10));
  revalidatePath(`${slugPath(slug)}/team/spot`);
}

export async function decideApplicant(slug: string, applicantId: string, accept: boolean) {
  await asLeader(slug);
  const res = await db.decideApplicant(applicantId, accept);
  revalidatePath("/", "layout");
  return res;
}

export async function pauseOrClose(form: FormData) {
  const input = z.object({ slug: z.string(), action: z.enum(["pause1", "pause2", "close"]), note: z.string().max(280).default("") }).parse(Object.fromEntries(form));
  const idea = await asLeader(input.slug);
  if (input.action === "close") {
    await db.closeProject(idea.id, input.note);
    revalidatePath("/", "layout");
    redirect(`${slugPath(input.slug)}/next/closed`);
  }
  const res = await db.pauseProject(idea.id, input.action === "pause1" ? 1 : 2, input.note);
  revalidatePath("/", "layout");
  redirect(res.ok ? `${slugPath(input.slug)}?paused=1` : `${slugPath(input.slug)}/pause?error=${res.reason}`);
}

export async function resumeProject(slug: string) {
  const idea = await asLeader(slug);
  await db.resumeProject(idea.id);
  revalidatePath("/", "layout");
}

export async function updateIdea(form: FormData) {
  const input = z.object({
    slug: z.string(), title: z.string().trim().min(2).max(40), pitch: z.string().trim().min(10).max(160), approval: z.string().optional(),
  }).parse(Object.fromEntries(form));
  const idea = await asLeader(input.slug);
  await db.updateIdea(idea.id, { title: input.title, pitch: input.pitch, approval: input.approval === "on" });
  revalidatePath("/", "layout");
  redirect(`${slugPath(input.slug)}/team?edited=1`);
}

// ───────── demo day
export async function bookDemoSlot(slug: string, time: string) {
  const { idea } = await asMember(slug);
  const res = await db.bookDemoSlot(idea.id, z.string().regex(/^\d{2}:\d{2}$/).parse(time));
  revalidatePath(slugPath(slug), "layout");
  if (res.ok) redirect(`${slugPath(slug)}/season?booked=${time}`);
  return res;
}

// ───────── after demo day
export async function proposeNext(form: FormData) {
  const input = z.object({ slug: z.string(), choice: z.enum(keys(NEXT_CHOICES)) }).parse(Object.fromEntries(form));
  const { idea } = await asMember(input.slug);
  await db.proposeNext(idea.id, input.choice);
  revalidatePath(slugPath(input.slug), "layout");
  redirect(`${slugPath(input.slug)}/next/vote`);
}

export async function castVote(slug: string, yes: boolean) {
  const { idea } = await asMember(slug);
  await db.castVote(idea.id, yes);
  revalidatePath("/", "layout");
  redirect(yes ? `${slugPath(slug)}/next/vote` : "/projects?left=1");
}

// ───────── safety
export async function sendReport(form: FormData) {
  const input = z.object({
    reason: z.enum(keys(REPORT_REASONS)), details: z.string().max(1000).default(""),
    targetUser: z.string().optional(), targetIdea: z.string().optional(), targetMessage: z.string().optional(), name: z.string().max(60).default(""),
  }).parse(Object.fromEntries(form));
  const { ref } = await db.report(input);
  const q = new URLSearchParams({ ref, ...(input.targetUser ? { user: input.targetUser, name: input.name } : {}) });
  redirect(`/report/sent?${q}`);
}

export async function blockPerson(userId: string, next: string) {
  await db.block(z.string().min(1).parse(userId));
  revalidatePath("/", "layout");
  redirect(safePath(next, "/discover"));
}

export async function unblockPerson(userId: string, path: string) {
  await db.unblock(userId);
  revalidatePath(safePath(path, "/"));
}

export async function reportTeamProblem(form: FormData) {
  const input = z.object({ slug: z.string(), kind: z.enum(keys(TEAM_PROBLEMS)), note: z.string().max(500).default("") }).parse(Object.fromEntries(form));
  const { idea } = await asMember(input.slug);
  if (input.kind === "leave") redirect(`${slugPath(input.slug)}/leave`);
  await db.teamProblem(idea.id, input.kind, input.note);
  revalidatePath("/fundi");
  redirect(`${slugPath(input.slug)}/problem?sent=${input.kind}`);
}
