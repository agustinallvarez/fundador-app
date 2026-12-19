import "server-only";
import { store } from "./demo-store";
import * as extra from "../demo/seed-projects";
import { MAX_PAUSE_DAYS, pausedDaysOf, projectWeek, seasonLength } from "../season";
import { removePreview, splitEquity, SLOTS_CHANGEABLE_UNTIL_WEEK, SLOT_MINUTES, SEASON_OPENS_AT, tally, VOTE_HOURS, vestedWeeks } from "../projects/rules";
import type { Idea, Skill, Task } from "../types";
import type { ProjectsSource } from "./projects-source";
import type { DemoSlot, RemovePreview, RemoveReason } from "../projects/types";

const me = () => ({ id: store.viewer.id, name: store.viewer.name, avatarUrl: store.viewer.avatarUrl });
const now = () => new Date().toISOString();
const idea = (id: string) => store.ideas.find((i) => i.id === id);
const leads = (i: Idea | undefined) => !!i && i.owner.id === store.viewer.id;
const departedOf = (ideaId: string) => store.departed.filter((d) => d.ideaId === ideaId);
const joined = (i: Idea, userId: string) => store.joinedAt[`${i.id}:${userId}`] ?? i.season?.startsOn ?? i.createdAt;

function notify(title: string, body: string | null, href: string | null, kind: "system" | "join" | "spot_filled" | "fundi" | "seal" = "system") {
  store.notifications.unshift({ id: `n${Date.now()}${Math.random()}`, kind, title, body, href, read: false, createdAt: now() });
}
function fundiSays(ideaId: string, body: string) {
  store.messages.push({ id: `m${Date.now()}`, ideaId, user: null, body, createdAt: now() });
}

function preview(i: Idea, userId: string): RemovePreview {
  const owners = i.members.length;
  const each = splitEquity(owners, departedOf(i.id).map((d) => d.vestedPct));
  return removePreview(each, vestedWeeks(joined(i, userId), new Date(), pausedDaysOf(i)), owners, departedOf(i.id).map((d) => d.vestedPct));
}

function drop(i: Idea, userId: string, reason: RemoveReason | "left") {
  const p = preview(i, userId);
  const m = i.members.find((x) => x.user.id === userId);
  if (!m || m.role === "idea") return p;
  i.members = i.members.filter((x) => x.user.id !== userId);
  const spot = i.spots.find((s) => s.filledBy?.id === userId);
  if (spot) spot.filledBy = null;
  if (i.status === "forming") i.status = "open";
  store.departed.push({ ideaId: i.id, user: m.user, skill: m.skill, leftAt: now(), vestedWeeks: p.vestedWeeks, vestedPct: p.vestedPct, reason });
  // their open tasks go back to the leader; fundi re-plans monday
  store.tasks.filter((t) => t.ideaId === i.id && t.owner?.id === userId && t.status !== "done").forEach((t) => (t.owner = i.owner));
  fundiSays(i.id, `${m.user.name} left the team and keeps ${p.vestedPct}% (${p.vestedWeeks} of 12 weeks vested). the ${m.skill ?? ""} spot is open again and i moved their open tasks to ${i.owner.name} until someone joins.`);
  return p;
}

export const demoProjects: ProjectsSource = {
  // ───────── tasks
  async createTask(input) {
    const i = idea(input.ideaId)!;
    const owner = i.members.find((m) => m.user.id === input.ownerId);
    const t: Task = {
      id: `t${Date.now()}`, ideaId: input.ideaId, week: input.week, title: input.title, owner: owner?.user ?? null,
      ownerSkill: owner?.skill ?? null, hours: input.hours, dueOn: input.dueOn, status: "todo", late: false,
      steps: input.steps.map((s) => ({ title: s, done: false })),
    };
    store.tasks.push(t);
    return t;
  },
  async updateTask(id, patch) {
    const t = store.tasks.find((x) => x.id === id);
    if (!t) return;
    const i = idea(t.ideaId)!;
    if (patch.ownerId !== undefined) {
      const m = i.members.find((x) => x.user.id === patch.ownerId);
      t.owner = m?.user ?? null;
      t.ownerSkill = m?.skill ?? null;
    }
    if (patch.title) t.title = patch.title;
    if (patch.hours) t.hours = patch.hours;
    if (patch.dueOn !== undefined) t.dueOn = patch.dueOn;
    if (patch.week) t.week = patch.week;
    if (patch.status) t.status = patch.status;
    t.late = t.status === "todo" && !!t.dueOn && t.dueOn < now().slice(0, 10);
  },
  async deleteTask(id) {
    store.tasks = store.tasks.filter((t) => t.id !== id);
  },
  async toggleStep(id, index) {
    const s = store.tasks.find((t) => t.id === id)?.steps[index];
    if (s) s.done = !s.done;
  },
  async addStep(id, title) {
    store.tasks.find((t) => t.id === id)?.steps.push({ title, done: false });
  },

  // ───────── season
  async seasonOverview() {
    const s = extra.frame.season!;
    const active = store.ideas.filter((i) => i.season?.id === s.id && i.status !== "archived");
    const openSpots = active.reduce((n, i) => n + i.spots.filter((x) => !x.filledBy).length, 0);
    return {
      season: s, started: new Date(s.startsOn) <= new Date(), membersIn: 142, opensAt: SEASON_OPENS_AT,
      ideasReady: active.length, teamsForming: active.filter((i) => i.spots.some((x) => !x.filledBy)).length,
      fullTeams: active.filter((i) => i.spots.every((x) => x.filledBy)).length, openSpots,
      waves: [
        { n: 1, label: "at 100 members · 30 people", people: 30, status: "done" },
        { n: 2, label: "week +1 · 28 people", people: 28, status: "done" },
        { n: 3, label: "week +2 · 26 people", people: 26, status: "open" },
        { n: 4, label: "week +3 · ~30 people", people: 30, status: "next" },
      ],
    };
  },

  // ───────── team
  async team(ideaId) {
    const i = idea(ideaId)!;
    const dep = departedOf(ideaId);
    const each = splitEquity(i.members.length, dep.map((d) => d.vestedPct));
    return {
      members: i.members.map((m) => ({ ...m, joinedAt: joined(i, m.user.id), equityPct: each })),
      departed: dep, inviteCode: `${i.slug}-7k2`, full: i.spots.every((s) => s.filledBy),
    };
  },
  async removePreview(ideaId, userId) {
    return preview(idea(ideaId)!, userId);
  },
  async removeMember(ideaId, userId, reason) {
    const i = idea(ideaId)!;
    if (!leads(i)) throw new Error("not_leader");
    const p = drop(i, userId, reason);
    notify(`you're no longer on ${i.title}`, `you keep ${p.vestedPct}%. thanks for the weeks you put in.`, null);
    return p;
  },
  async leaveProject(ideaId) {
    return drop(idea(ideaId)!, store.viewer.id, "left");
  },
  async changeRole(ideaId, userId, skill) {
    const i = idea(ideaId)!;
    if (!leads(i)) return;
    const m = i.members.find((x) => x.user.id === userId);
    if (m) m.skill = skill as Skill;
    const spot = i.spots.find((s) => s.filledBy?.id === userId);
    if (spot) spot.skill = skill as Skill;
  },
  async fitSuggestions(ideaId) {
    const i = idea(ideaId)!;
    const open = i.spots.filter((s) => !s.filledBy).map((s) => s.skill);
    return extra.suggestions
      .filter((s) => !i.members.some((m) => m.user.id === s.user.id) && !store.blocks.includes(s.user.id))
      .map((s) => ({ ...s, skill: open[0] ?? s.skill }));
  },
  async inviteToSpot(ideaId, userIds) {
    userIds.forEach((userId) => store.invites.push({ ideaId, userId }));
  },
  async applicants(ideaId) {
    return store.applicants.filter((a) => a.ideaId === ideaId && new Date(a.expiresAt) > new Date() && !store.blocks.includes(a.user.id));
  },
  async decideApplicant(id, accept) {
    const a = store.applicants.find((x) => x.id === id);
    if (!a) return { ok: false, reason: "spot_taken" };
    const i = idea(a.ideaId)!;
    if (!leads(i)) return { ok: false, reason: "not_leader" };
    store.applicants = store.applicants.filter((x) => x.id !== id);
    if (!accept) return { ok: true };
    const spot = i.spots.find((s) => s.skill === a.skill && !s.filledBy);
    if (!spot) return { ok: false, reason: "spot_taken" };
    spot.filledBy = a.user;
    i.members.push({ user: a.user, role: "member", skill: a.skill });
    store.joinedAt[`${i.id}:${a.user.id}`] = now();
    // the other requests for the same spot close once it's filled
    if (!i.spots.some((s) => s.skill === a.skill && !s.filledBy)) store.applicants = store.applicants.filter((x) => !(x.ideaId === i.id && x.skill === a.skill));
    if (i.spots.every((s) => s.filledBy)) i.status = "forming";
    fundiSays(i.id, `${a.user.name} joined as ${a.skill}. i'll add them to monday's plan.`);
    return { ok: true };
  },
  async pauseProject(ideaId, weeks, note) {
    const i = idea(ideaId)!;
    if (!leads(i)) return { ok: false, reason: "not_leader" };
    const days = weeks * 7;
    if ((i.pausedDays ?? 0) + days > MAX_PAUSE_DAYS) return { ok: false, reason: "limit" };
    i.pausedDays = (i.pausedDays ?? 0) + days;
    i.pausedUntil = new Date(Date.now() + days * 864e5).toISOString();
    i.pauseNote = note || null;
    fundiSays(i.id, `harvest is paused for ${weeks} week${weeks > 1 ? "s" : ""}${note ? `: "${note}"` : ""}. the season clock stops for you and i'll move every date by ${days} days.`.replace("harvest", i.title));
    store.tasks.filter((t) => t.ideaId === i.id && t.status === "todo" && t.dueOn).forEach((t) => {
      t.dueOn = new Date(new Date(t.dueOn!).getTime() + days * 864e5).toISOString().slice(0, 10);
      t.late = false;
    });
    return { ok: true };
  },
  async resumeProject(ideaId) {
    const i = idea(ideaId)!;
    if (!leads(i) || !i.pausedUntil) return;
    const left = Math.max(0, Math.ceil((new Date(i.pausedUntil).getTime() - Date.now()) / 864e5));
    i.pausedDays = Math.max(0, (i.pausedDays ?? 0) - left);
    i.pausedUntil = null;
    fundiSays(i.id, "you're back. i'm drafting the rest of this week now.");
  },
  async closeProject(ideaId, note) {
    const i = idea(ideaId)!;
    if (!leads(i)) return;
    i.status = "archived";
    i.closedAt = now();
    fundiSays(i.id, `${i.owner.name} closed ${i.title}${note ? `: "${note}"` : ""}. everyone keeps their seals and vested parts.`);
    i.members.filter((m) => m.user.id !== store.viewer.id).forEach(() => notify(`${i.title} was closed`, note || null, `/projects/${i.slug}/next/closed`));
  },
  async updateIdea(ideaId, patch) {
    const i = idea(ideaId)!;
    if (!leads(i)) return;
    if (patch.title) i.title = patch.title;
    if (patch.pitch) i.pitch = patch.pitch;
    if (patch.approval !== undefined) i.approval = patch.approval;
    i.editedAt = now();
  },

  // ───────── demo day
  async demoDay(ideaId) {
    const i = idea(ideaId)!;
    const s = i.season!;
    const booked = (store.slots[s.id] ??= {});
    const times = Array.from({ length: 12 }, (_, k) => {
      const m = 18 * 60 + k * SLOT_MINUTES;
      return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
    });
    const slots: DemoSlot[] = times.map((t) => {
      const who = booked[t];
      const owner = who ? store.ideas.find((x) => x.slug === who || x.title === who) : null;
      return { time: t, ideaId: owner?.id ?? (who ? `ext-${who}` : null), ideaTitle: owner?.title ?? who ?? null };
    });
    const week = projectWeek(i);
    const demo = new Date(s.demoDay);
    return {
      date: s.demoDay, week: seasonLength(s), tz: "lisbon", slotMinutes: SLOT_MINUTES, slots,
      mySlot: slots.find((x) => x.ideaId === i.id)?.time ?? null, changeableUntilWeek: SLOTS_CHANGEABLE_UNTIL_WEEK,
      live: new Date().toDateString() === demo.toDateString() || (week >= seasonLength(s) && Math.abs(Date.now() - demo.getTime()) < 864e5),
      watching: 214,
    };
  },
  async bookDemoSlot(ideaId, time) {
    const i = idea(ideaId)!;
    if (projectWeek(i) > SLOTS_CHANGEABLE_UNTIL_WEEK) return { ok: false, reason: "locked" };
    const booked = (store.slots[i.season!.id] ??= {});
    if (booked[time] && booked[time] !== i.slug) return { ok: false, reason: "taken" };
    for (const t of Object.keys(booked)) if (booked[t] === i.slug) delete booked[t];
    booked[time] = i.slug;
    return { ok: true };
  },

  // ───────── after demo day
  async wrapped(ideaId) {
    const i = idea(ideaId)!;
    const tasks = store.tasks.filter((t) => t.ideaId === ideaId);
    const weeks = seasonLength(i.season);
    const reached = !!i.season && new Date(i.season.demoDay) <= new Date();
    return { weeks, weeksDone: Math.min(weeks, projectWeek(i)), tasksDone: tasks.filter((t) => t.status === "done").length + (i.id === "i-sunday" ? 27 : 0), seals: 3, reachedDemoDay: reached };
  },
  async nextVote(ideaId) {
    const v = store.votes[ideaId];
    if (!v) return null;
    const closed = new Date(v.closesAt) <= new Date();
    return { ...v, result: tally(v.choice, v.ballots, closed) };
  },
  async proposeNext(ideaId, choice) {
    const i = idea(ideaId)!;
    store.votes[ideaId] = {
      id: `v${Date.now()}`, choice, proposedBy: me(), closesAt: new Date(Date.now() + VOTE_HOURS * 36e5).toISOString(),
      ballots: i.members.map((m) => ({
        user: m.user,
        // demo: the proposer votes yes, two teammates already answered
        vote: m.user.id === store.viewer.id ? "yes" : m.role === "idea" ? "yes" : m.user.id === "u-leo" ? "yes" : null,
      })),
      result: "pending",
    };
    i.members.filter((m) => m.user.id !== store.viewer.id).forEach(() => notify(`vote on what's next for ${i.title}`, "48 h to answer. majority wins.", `/projects/${i.slug}/next/vote`));
  },
  async castVote(ideaId, yes) {
    const v = store.votes[ideaId];
    const b = v?.ballots.find((x) => x.user.id === store.viewer.id);
    if (b) b.vote = yes ? "yes" : "no";
    if (v && !yes) await demoProjects.leaveProject(ideaId); // saying no means stepping out with your vested part
  },

  // ───────── safety
  async person(userId) {
    const i = store.ideas.find((x) => x.members.some((m) => m.user.id === userId));
    const m = i?.members.find((x) => x.user.id === userId);
    if (!m) return null;
    return {
      user: m.user, skills: m.skill ? [m.skill] : [], city: i?.city ?? null,
      projects: store.ideas.filter((x) => x.members.some((y) => y.user.id === userId)).length, blocked: store.blocks.includes(userId),
    };
  },
  async report(input) {
    const ref = `R-${2200 + store.reports.length + 91}`;
    store.reports.push({ ...input, ref, at: now() });
    return { ref };
  },
  async block(userId) {
    if (!store.blocks.includes(userId)) store.blocks.push(userId);
  },
  async unblock(userId) {
    store.blocks = store.blocks.filter((b) => b !== userId);
  },
  async blockedIds() {
    return store.blocks;
  },
  async teamProblem(ideaId, kind, note) {
    store.fundi.unshift({
      id: `f${Date.now()}`, ideaId, kind: "nudge", title: "private · team", needsAction: true, createdAt: now(),
      body: note || "thanks for telling me. i'll check in quietly and suggest a fix.", payload: { problem: kind, private: true },
    });
  },
};
