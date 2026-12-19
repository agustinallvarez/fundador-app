import "server-only";
import { cookies } from "next/headers";
import { store } from "../../data/demo-store";
import { people } from "../../demo/seed";
import type { FundiEvent, Hours, Idea, PlanTier, Task } from "../../types";
import { addDays, DEFAULT_WEEKS, draftRoadmap, isoDate, skillsOf, slipOptions } from "../engine";
import type { FundiProject, FundiSettings, Interview, RoadmapPlan, TaskChange } from "../types";
import type { FundiStore } from "./source";

// Demo: tomás leads harvest on founder, so marta (builder) gets the full fundi there.
// Set the cookie fundador_demo_leader_plan=none to see "fundi is paused" (Figma 18.04).
export const LEADER_COOKIE = "fundador_demo_leader_plan";
const HOURS: Record<string, Hours> = { [people.tomas.id]: "6-10", [people.leo.id]: "6-10", [people.sam.id]: "3-5", [people.marta.id]: "6-10" };

const fundi = {
  roadmaps: new Map<string, RoadmapPlan>(),
  settings: new Map<string, FundiSettings>(),
  interviews: new Map<string, Interview>(),
  asks: [] as { at: string; ideaId: string }[],
  keys: new Set<string>(),
  seeded: false,
  patched: false,
};

function seedOnce() {
  if (fundi.seeded) return;
  fundi.seeded = true;
  const harvest = store.ideas.find((i) => i.slug === "harvest");
  if (!harvest) return;
  const weeks = DEFAULT_WEEKS;
  const roadmap = draftRoadmap(skillsOf({ idea: harvest } as FundiProject), weeks);
  roadmap[0] = { ...roadmap[0], title: "farms + restaurants interviews", outcome: "10 restaurants and 5 farms, in their words" };
  fundi.roadmaps.set(harvest.id, { ideaId: harvest.id, weeks, milestones: roadmap, approvedAt: new Date(Date.now() - 20 * 864e5).toISOString(), createdAt: new Date(Date.now() - 21 * 864e5).toISOString() });
  const now = new Date().toISOString();
  // last week's pulse (Figma 05.05): great, heavy, good, good
  const feel = [[people.tomas.id, "great"], [people.leo.id, "heavy"], [people.sam.id, "good"]] as const;
  for (const [userId, feeling] of feel) store.checkins.push({ ideaId: harvest.id, userId, week: 3, feeling, stuck: userId === people.leo.id ? "stripe webhooks" : "", createdAt: now });
}

const viewerId = () => store.viewer.id;
const isMember = (i: Idea) => i.members.some((m) => m.user.id === viewerId());

async function leaderPlan(idea: Idea): Promise<PlanTier> {
  if (idea.owner.id === viewerId()) return ((await cookies()).get("fundador_demo_plan")?.value as PlanTier) ?? "none";
  return ((await cookies()).get(LEADER_COOKIE)?.value as PlanTier) ?? "founder";
}

async function build(idea: Idea): Promise<FundiProject> {
  seedOnce();
  const p: FundiProject = {
    idea,
    tasks: store.tasks.filter((t) => t.ideaId === idea.id),
    checkins: store.checkins.filter((c) => c.ideaId === idea.id),
    leader: { ...idea.owner, plan: await leaderPlan(idea) },
    memberHours: Object.fromEntries(idea.members.map((m) => [m.user.id, m.user.id === viewerId() ? store.viewer.hours : HOURS[m.user.id] ?? null])),
    settings: fundi.settings.get(idea.id) ?? { mondayPlan: true, fridayRecap: true, checkinsInChat: false },
    roadmap: fundi.roadmaps.get(idea.id) ?? null,
  };
  patchSeed(p);
  return p;
}

/** The seeded "orders api slipped" card gets real, appliable options and the cron's dedupe key. */
function patchSeed(p: FundiProject) {
  if (fundi.patched || p.idea.slug !== "harvest") return;
  fundi.patched = true;
  const task = p.tasks.find((t) => t.title === "orders api");
  const seeded = store.fundi.find((e) => e.id === "f2");
  if (!task || !seeded) return;
  seeded.payload = { taskId: task.id, ownerId: task.owner?.id, daysLate: 1, options: slipOptions(p, task, new Date()) };
  fundi.keys.add(`slip:${task.id}:${task.dueOn}`);
}

function apply(ideaId: string, changes: TaskChange[]) {
  const find = (id: string) => store.tasks.find((t) => t.id === id && t.ideaId === ideaId);
  const person = (id: string | null) => {
    if (!id) return null;
    const m = store.ideas.find((i) => i.id === ideaId)?.members.find((x) => x.user.id === id);
    return m ? { user: m.user, skill: m.skill } : null;
  };
  const make = (title: string, ownerId: string | null, week: number, hours: number, due: string | null, n: number): Task => {
    const p = person(ownerId);
    return { id: `tf${Date.now().toString(36)}${n}`, ideaId, week, title, owner: p?.user ?? null, ownerSkill: p?.skill ?? null, hours, dueOn: due, status: "todo", late: false, steps: [] };
  };
  changes.forEach((c, n) => {
    if (c.op === "create") { store.tasks.push(make(c.title, c.ownerId, c.week, c.hours, c.due ?? null, n)); return; }
    const t = find(c.taskId);
    if (!t) return;
    if (c.op === "move") {
      const from = t.week;
      if (c.toWeek) t.week = c.toWeek;
      if (c.toDue) t.dueOn = c.toDue;
      else if (c.toWeek && t.dueOn) t.dueOn = addDays(t.dueOn, 7 * (c.toWeek - from));
      t.late = t.status === "todo" && !!t.dueOn && t.dueOn < isoDate(new Date());
    } else if (c.op === "reassign") {
      const p = person(c.toUserId);
      if (p) { t.owner = p.user; t.ownerSkill = p.skill; }
    } else if (c.op === "resize") t.hours = c.hours;
    else if (c.op === "cut") t.status = "moved";
    else if (c.op === "split") {
      const [first, ...rest] = c.parts;
      if (first) { t.title = first.title; t.hours = first.hours; if (first.due) { t.dueOn = first.due; t.late = false; } }
      rest.forEach((part, k) => store.tasks.push(make(part.title, part.ownerId, t.week, part.hours, part.due ?? t.dueOn, n * 10 + k)));
    }
  });
}

export const demoFundi: FundiStore = {
  async project(ideaId) {
    const idea = store.ideas.find((i) => i.id === ideaId);
    return idea && isMember(idea) ? build(idea) : null;
  },
  async projectBySlug(slug) {
    const idea = store.ideas.find((i) => i.slug === slug);
    return idea && isMember(idea) ? build(idea) : null;
  },
  async projectsForTick() {
    return Promise.all(store.ideas.filter((i) => i.status === "active").map(build));
  },

  async feed(ideaId) {
    seedOnce();
    const mine = new Set(store.ideas.filter(isMember).map((i) => i.id));
    return store.fundi
      .filter((e) => (!ideaId || e.ideaId === ideaId) && (!e.ideaId || mine.has(e.ideaId)))
      .filter((e) => !(e as FundiEvent & { userId?: string | null }).userId || (e as FundiEvent & { userId?: string | null }).userId === viewerId())
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },
  async event(id) {
    return store.fundi.find((e) => e.id === id) ?? null;
  },
  async addEvents(events) {
    let n = 0;
    for (const e of events) {
      if (e.dedupeKey && fundi.keys.has(e.dedupeKey)) continue;
      if (e.dedupeKey) fundi.keys.add(e.dedupeKey);
      const { dedupeKey, ...rest } = e; // eslint-disable-line @typescript-eslint/no-unused-vars
      store.fundi.unshift({ ...rest, id: `fe${Date.now().toString(36)}${n++}`, createdAt: new Date().toISOString() });
    }
    return n;
  },
  async resolve(id, choice) {
    const e = store.fundi.find((x) => x.id === id);
    if (e) { e.needsAction = false; e.payload = { ...e.payload, choice: choice ?? null, resolvedAt: new Date().toISOString() }; }
  },

  async applyChanges(ideaId, changes) {
    apply(ideaId, changes);
  },
  async saveRoadmap(ideaId, milestones, weeks, approved) {
    const prev = fundi.roadmaps.get(ideaId);
    fundi.roadmaps.set(ideaId, { ideaId, weeks, milestones, approvedAt: approved ? new Date().toISOString() : prev?.approvedAt ?? null, createdAt: prev?.createdAt ?? new Date().toISOString() });
    const idea = store.ideas.find((i) => i.id === ideaId);
    if (idea) idea.plan = milestones.map((m) => ({ week: m.week, title: m.title }));
  },
  async saveSettings(ideaId, s) {
    fundi.settings.set(ideaId, s);
  },
  async say(ideaId, body) {
    store.messages.push({ id: `mf${Date.now().toString(36)}`, ideaId, user: null, body, createdAt: new Date().toISOString() });
  },

  async interview(ideaId) {
    return fundi.interviews.get(ideaId) ?? null;
  },
  async saveInterview(ideaId, turns, done) {
    const prev = fundi.interviews.get(ideaId);
    fundi.interviews.set(ideaId, { id: prev?.id ?? `iv-${ideaId}`, ideaId, turns, doneAt: done ? new Date().toISOString() : null });
  },

  async asksSince(iso) {
    return fundi.asks.filter((a) => a.at >= iso).length;
  },
  async logAsk(ideaId) {
    fundi.asks.push({ at: new Date().toISOString(), ideaId });
  },
};
