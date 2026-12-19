// Fundi's rules, without the model. Deterministic and pure, so the cron, the demo
// and the tests all agree. Claude rewrites the words and drafts richer plans when a
// key is set (see ./ai.ts), but every decision fundi takes can be made from here.
import { projectWeek, seasonWeek } from "../season";
import type { Hours, Idea, Skill, Task } from "../types";
import type { CheckinRecord, FundiProject, Milestone, NewFundiEvent, Person, SlipOption, TaskChange, WeekPlanRow } from "./types";

export const DEFAULT_WEEKS = 12;
const DAY = 86_400_000;

// ───────────── time helpers
export const isoDate = (d: Date) => d.toISOString().slice(0, 10);
export const addDays = (iso: string, n: number) => isoDate(new Date(new Date(iso + "T12:00:00Z").getTime() + n * DAY));
export const dayName = (iso: string | null) =>
  iso ? new Date(iso + "T12:00:00Z").toLocaleDateString("en-GB", { weekday: "long" }).toLowerCase() : "";
export function daysLate(t: Task, now: Date) {
  if (t.status !== "todo" || !t.dueOn) return 0;
  return Math.floor((new Date(isoDate(now)).getTime() - new Date(t.dueOn).getTime()) / DAY);
}
export const firstName = (p: Pick<Person, "name"> | null) => (p?.name ?? "someone").split(" ")[0];

/** Weekly hour budget from the hours band people pick at onboarding. */
export function hourBudget(h: Hours | null | undefined) {
  return h === "3-5" ? 5 : h === "6-10" ? 9 : h === "10+" ? 12 : 6;
}

// ───────────── the 12-week plan
type Template = { title: string; outcome: string; owners: (Skill | "idea")[] };
const TEMPLATE: Template[] = [
  { title: "problem + first conversations", outcome: "10 people who have the problem, in their words", owners: ["idea", "growth", "product"] },
  { title: "brand + landing", outcome: "name, logo and a landing page that says one thing", owners: ["design", "content"] },
  { title: "waitlist live", outcome: "landing live with a waitlist and the first 50 sign-ups", owners: ["growth", "development"] },
  { title: "clickable prototype", outcome: "the core flow, clickable, tested with 5 people", owners: ["design", "product"] },
  { title: "core build", outcome: "the one thing the product does, working end to end", owners: ["development", "data"] },
  { title: "first pilot customers", outcome: "3 pilot customers agreed to try it", owners: ["idea", "sales", "growth"] },
  { title: "mvp live", outcome: "the pilots use it without you in the room", owners: ["development", "design"] },
  { title: "pricing + payments", outcome: "a price, and the first payment taken", owners: ["idea", "development", "sales"] },
  { title: "growth experiment", outcome: "one channel tested, numbers written down", owners: ["growth", "content"] },
  { title: "feedback + fixes", outcome: "the top 5 complaints fixed", owners: ["development", "design", "operations"] },
  { title: "numbers + story", outcome: "the 3 numbers and the story for demo day", owners: ["idea", "data", "growth"] },
  { title: "demo rehearsal", outcome: "a 3-minute demo the whole team can give", owners: ["idea", "design", "development", "growth"] },
];

/** Template roadmap compressed to `weeks` and filtered to the skills the team actually has. */
export function draftRoadmap(skills: Skill[], weeks = DEFAULT_WEEKS): Milestone[] {
  const have = new Set<Skill | "idea">(["idea", ...skills]);
  const n = Math.max(1, Math.min(weeks, TEMPLATE.length));
  const pick = Array.from({ length: n }, (_, i) => TEMPLATE[Math.round((i * (TEMPLATE.length - 1)) / Math.max(1, n - 1))]);
  return pick.map((m, i) => {
    const owners = m.owners.filter((o) => have.has(o)) as Milestone["owners"];
    return { week: i + 1, title: m.title, outcome: m.outcome, owners: owners.length ? owners : ["idea"] };
  });
}

// ───────────── people
export function teamOf(p: FundiProject) {
  return p.idea.members.map((m) => ({
    person: m.user,
    role: m.role === "idea" ? "idea" : (m.skill ?? "member"),
    budget: hourBudget(p.memberHours[m.user.id]),
  }));
}

/** Monday plan rows (Figma 05.02): one row per person with their hours vs budget. */
export function weekPlan(p: FundiProject, week: number): WeekPlanRow[] {
  return teamOf(p).map(({ person, role, budget }) => {
    const mine = p.tasks.filter((t) => t.week === week && t.owner?.id === person.id && t.status !== "moved");
    return { person, role, budget, hours: mine.reduce((s, t) => s + t.hours, 0), tasks: mine.map((t) => ({ title: t.title, hours: t.hours, due: t.dueOn })) };
  });
}

/**
 * Draft next week's tasks from the roadmap when the team hasn't written any.
 * One task per owner of the milestone, sized to their budget, due on friday.
 */
export function draftWeekTasks(p: FundiProject, week: number, monday: string): TaskChange[] {
  if (p.tasks.some((t) => t.week === week)) return [];
  const m = p.roadmap?.milestones.find((x) => x.week === week) ?? draftRoadmap(skillsOf(p), p.roadmap?.weeks).find((x) => x.week === week);
  if (!m) return [];
  const team = teamOf(p);
  const due = addDays(monday, 4);
  return m.owners.flatMap((o) => {
    const who = team.find((t) => t.role === o);
    if (!who) return [];
    return [{ op: "create" as const, title: o === "idea" ? `${m.title} · lead + customers` : `${m.title} · ${o}`, ownerId: who.person.id, week, hours: Math.min(6, Math.max(2, Math.round(who.budget * 0.6))), due }];
  });
}
export const skillsOf = (p: FundiProject) => p.idea.members.map((m) => m.skill).filter(Boolean) as Skill[];

// ───────────── slips
/** Three honest ways forward when a task slips (Figma 05.04). Never blame, always concrete. */
export function slipOptions(p: FundiProject, task: Task, now: Date): SlipOption[] {
  const owner = firstName(task.owner);
  const today = isoDate(now);
  const due = task.dueOn && task.dueOn > today ? task.dueOn : today;
  const blocked = blockedBy(p, task);
  const plan = weekPlan(p, task.week);
  const helper = plan
    .filter((r) => r.person.id !== task.owner?.id)
    .sort((a, b) => b.budget - b.hours - (a.budget - a.hours))[0];
  const half = Math.max(1, Math.round(task.hours / 2));
  const more: SlipOption = {
    id: "more",
    title: "give it 2 more days",
    body: `${owner} keeps it.${blocked[0] ? ` ${firstName(blocked[0].owner)}'s ${blocked[0].title} moves to ${dayName(addDays(blocked[0].dueOn ?? due, 2))}.` : ""}`,
    changes: [{ op: "move", taskId: task.id, toDue: addDays(due, 2) }, ...blocked.slice(0, 2).map((b) => ({ op: "move" as const, taskId: b.id, toDue: addDays(b.dueOn ?? due, 2) }))],
  };
  const split: SlipOption = helper
    ? {
        id: "split",
        title: "split it",
        body: `${owner} keeps the core, ${firstName(helper.person)} takes the rest (${half}h).`,
        changes: [{ op: "split", taskId: task.id, parts: [
          { title: `${task.title} · core`, ownerId: task.owner?.id ?? null, hours: task.hours - half, due: addDays(due, 1) },
          { title: `${task.title} · rest`, ownerId: helper.person.id, hours: half, due: addDays(due, 2) },
        ] }],
      }
    : { id: "split", title: "split it", body: `${owner} ships a first half this week, the rest next week.`, changes: [{ op: "resize", taskId: task.id, hours: half }, { op: "create", title: `${task.title} · part 2`, ownerId: task.owner?.id ?? null, week: task.week + 1, hours: half }] };
  const cut: SlipOption = {
    id: "cut",
    title: "cut scope",
    body: `a manual version for week ${pad2(task.week)}, the full ${task.title} in week ${pad2(task.week + 1)}.`,
    changes: [
      { op: "move", taskId: task.id, toWeek: task.week + 1 },
      { op: "create", title: `manual ${task.title}`, ownerId: task.owner?.id ?? null, week: task.week, hours: 1, due },
    ],
  };
  return [more, split, cut];
}
const pad2 = (n: number) => String(n).padStart(2, "0");

/** Tasks of other people this week that are due after this one: the ones a slip pushes. */
export function blockedBy(p: FundiProject, task: Task) {
  return p.tasks.filter((t) => t.id !== task.id && t.week === task.week && t.status === "todo" && t.owner?.id !== task.owner?.id && !!t.dueOn && !!task.dueOn && t.dueOn >= task.dueOn);
}

// ───────────── follow-ups (the daily tick)
/**
 * What fundi should say today. Every event carries a dedupeKey so a re-run of the
 * cron never says the same thing twice.
 *  - due tomorrow → a reminder to the owner
 *  - 1 day late → a follow-up to the owner
 *  - 2+ days late, or late and pushing others → slip options for the team (full fundi only)
 */
export function followUps(p: FundiProject, now: Date, level: "full" | "basic"): NewFundiEvent[] {
  const out: NewFundiEvent[] = [];
  const tomorrow = addDays(isoDate(now), 1);
  for (const t of p.tasks) {
    if (t.status !== "todo" || !t.owner) continue;
    const late = daysLate(t, now);
    const who = firstName(t.owner);
    if (t.dueOn === tomorrow) {
      out.push({ ideaId: p.idea.id, userId: t.owner.id, kind: "nudge", title: `${t.title} is due tomorrow`, body: `${t.title} is due ${dayName(t.dueOn)}. need anything from the team?`, needsAction: false, dedupeKey: `due:${t.id}:${t.dueOn}`, payload: { taskId: t.id } });
    }
    const pushes = blockedBy(p, t).length > 0;
    if (late === 1 && !(level === "full" && pushes)) {
      out.push({ ideaId: p.idea.id, userId: t.owner.id, kind: "follow_up", title: "follow-up", body: `${t.title} was due yesterday. a new day that works, ${who}?`, needsAction: true, dedupeKey: `late:${t.id}:${t.dueOn}`, payload: { taskId: t.id, options: [
        { id: "today", title: "today", body: "i'm on it" },
        { id: "tomorrow", title: "tomorrow", body: "one more day" },
        { id: "help", title: "i need help", body: "fundi asks the team" },
      ] } });
    }
    if (level === "full" && (late >= 2 || (late >= 1 && pushes))) {
      const opts = slipOptions(p, t, now);
      const blocked = blockedBy(p, t);
      out.push({ ideaId: p.idea.id, userId: null, kind: "slip", title: `${t.title} slipped`, body: blocked.length
        ? `${who}'s task blocks ${blocked.slice(0, 2).map((b) => `${firstName(b.owner)}'s ${b.title}`).join(" and ")}. three ways forward:`
        : `${who}'s task is ${late} days late. three ways forward:`, needsAction: true, dedupeKey: `slip:${t.id}:${t.dueOn}`, payload: { taskId: t.id, ownerId: t.owner.id, daysLate: late, options: opts } });
    }
  }
  return out;
}

// ───────────── cheers: motivation from the tracking itself (full fundi)
/**
 * Small, earned pushes from the week's real progress. Deduped, so each one is said once:
 *  - someone closes every task they had this week → the team hears it
 *  - the team passes half of the week's tasks → one line with the count
 *  - every task of the week is done → one line before friday
 */
export function cheers(p: FundiProject, week: number): NewFundiEvent[] {
  const tasks = p.tasks.filter((t) => t.week === week && t.status !== "moved");
  if (!tasks.length) return [];
  const done = tasks.filter((t) => t.status === "done").length;
  const out: NewFundiEvent[] = [];
  const say = (key: string, title: string, body: string) =>
    out.push({ ideaId: p.idea.id, userId: null, kind: "nudge", title, body, needsAction: false, dedupeKey: `cheer:${key}:${p.idea.id}:${week}` });
  for (const m of p.idea.members) {
    const mine = tasks.filter((t) => t.owner?.id === m.user.id);
    if (mine.length && mine.every((t) => t.status === "done"))
      say(`all:${m.user.id}`, `${firstName(m.user)} closed the week`, `${firstName(m.user)} finished all ${mine.length} of their week ${pad2(week)} tasks. ${done} of ${tasks.length} done for the team.`);
  }
  if (done === tasks.length) say("done", `week ${pad2(week)} is done`, `every task of week ${pad2(week)} is done. that's how ${p.idea.title} gets to demo day.`);
  else if (done * 2 >= tasks.length) say("half", "halfway there", `${done} of ${tasks.length} tasks done for week ${pad2(week)}. keep it moving.`);
  return out;
}

// ───────────── recap
export interface Recap {
  week: number;
  done: number;
  total: number;
  onTimePct: number;
  slipped: number;
  shipped: string[];
  pulse: { person: Person; feeling: CheckinRecord["feeling"] | null }[];
  next: string;
}

/** Friday recap (Figma 05.05): what shipped, what moved, the pulse, and next week's adjustment. */
export function recap(p: FundiProject, week: number): Recap {
  const tasks = p.tasks.filter((t) => t.week === week);
  const done = tasks.filter((t) => t.status === "done");
  const slipped = tasks.filter((t) => t.status === "moved" || t.late).length;
  const onTime = done.length ? Math.round((100 * (done.length - Math.min(done.length, slipped))) / Math.max(1, tasks.length)) : 0;
  const pulse = p.idea.members.map((m) => ({ person: m.user, feeling: p.checkins.find((c) => c.userId === m.user.id && c.week === week)?.feeling ?? null }));
  const heavy = pulse.find((x) => x.feeling === "heavy");
  const plan = weekPlan(p, week);
  const over = plan.find((r) => r.hours > r.budget);
  const who = heavy?.person ?? over?.person;
  const budget = who ? plan.find((r) => r.person.id === who.id)?.budget ?? 6 : 0;
  const light = plan.filter((r) => r.person.id !== who?.id).sort((a, b) => b.budget - b.hours - (a.budget - a.hours))[0];
  const next = who
    ? `next week i'm keeping ${firstName(who)} under ${budget} hours${light ? ` and moving one task to ${firstName(light.person)}` : ""}.`
    : slipped
      ? "next week i'm sizing tasks a little smaller."
      : "same rhythm next week. nice work.";
  return { week, done: done.length, total: tasks.length, onTimePct: tasks.length ? Math.min(100, onTime) : 0, slipped, shipped: done.map((t) => t.title), pulse, next };
}

export function recapEvent(p: FundiProject, week: number): NewFundiEvent {
  const r = recap(p, week);
  const pct = r.total ? Math.round((100 * r.done) / r.total) : 0;
  const body = `week ${pad2(week)} closed at ${pct}%. ${r.done}/${r.total} done, ${r.slipped} slipped. ${r.next}`;
  return { ideaId: p.idea.id, userId: null, kind: "recap", title: `recap · week ${pad2(week)}`, body, needsAction: false, dedupeKey: `recap:${p.idea.id}:${week}`, payload: { recap: r } };
}

export function planEvent(p: FundiProject, week: number, drafted: TaskChange[]): NewFundiEvent {
  const rows = weekPlan(p, week);
  const created = drafted.filter((c) => c.op === "create");
  const hours = rows.reduce((s, r) => s + r.hours, 0) + created.reduce((s, c) => s + (c.op === "create" ? c.hours : 0), 0);
  const tasks = p.tasks.filter((t) => t.week === week).length + created.length;
  const people = new Set([...p.tasks.filter((t) => t.week === week).map((t) => t.owner?.id), ...created.map((c) => (c.op === "create" ? c.ownerId : null))].filter(Boolean)).size;
  return { ideaId: p.idea.id, userId: null, kind: "plan", title: `plan for week ${pad2(week)}`, body: `monday's plan is ready. ${tasks} tasks across ${people} people, about ${Math.round(hours)} hours.`, needsAction: true, dedupeKey: `plan:${p.idea.id}:${week}`, payload: { week, changes: drafted } };
}

/** Plain-text project snapshot for the model. Kept stable so it caches well. */
export function snapshot(p: FundiProject, week: number) {
  const weeks = p.roadmap?.weeks ?? p.idea.season?.weeks ?? DEFAULT_WEEKS;
  const team = teamOf(p).map((t) => `${t.person.name} [${t.person.id}] (${t.role}, ~${t.budget}h/week)`).join(", ");
  const roadmap = (p.roadmap?.milestones ?? draftRoadmap(skillsOf(p), weeks)).map((m) => `  w${m.week} ${m.title}: ${m.outcome}`).join("\n");
  const tasks = p.tasks
    .filter((t) => Math.abs(t.week - week) <= 1)
    .map((t) => `  [${t.id}] w${t.week} ${t.title} · ${t.owner?.name ?? "unassigned"} · ${t.hours}h · due ${t.dueOn ?? "-"} · ${t.status}${t.late ? " · LATE" : ""}`)
    .join("\n");
  const pulse = p.checkins.filter((c) => c.week >= week - 1).map((c) => `  ${c.userId} w${c.week}: ${c.feeling}${c.stuck ? ` · stuck: ${c.stuck}` : ""}`).join("\n");
  return `team ${p.idea.title}: ${p.idea.pitch}\nweek ${week} of ${weeks}. demo day after week ${weeks}.\nmembers: ${team}\nroadmap:\n${roadmap}\ntasks (this week ±1):\n${tasks || "  none"}\ncheck-ins:\n${pulse || "  none yet"}`;
}

/**
 * The team's current week for fundi (1..). One place to swap in the season module's
 * projectWeek() (which also skips paused days) once it lands on main.
 */
/** The team's week: season week minus paused days (projects module). */
export function fundiWeek(idea: Pick<Idea, "season" | "pausedUntil" | "pausedDays">, now = new Date()) {
  return Math.max(1, projectWeek(idea, now));
}
