import "server-only";
import { createClient } from "../supabase/server";
import { seasonLength } from "../season";
import { removePreview, SEASON_OPENS_AT, SLOT_MINUTES, SLOTS_CHANGEABLE_UNTIL_WEEK, splitEquity, tally, vestedWeeks, WAVE_SIZE } from "../projects/rules";
import type { Task } from "../types";
import type { Applicant, Ballot, DepartedMember, NextVote, RemoveReason, TeamMember, Wave } from "../projects/types";
import type { ProjectsSource } from "./projects-source";

type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const person = (p: Row | null) => (p ? { id: p.id, name: p.name, avatarUrl: p.avatar_url } : null);

async function ctx() {
  const sb = await createClient();
  const { data } = await sb.auth.getUser();
  return { sb, id: data.user?.id ?? null };
}
function fail(error: { message: string } | null, reasons: string[]) {
  return error ? reasons.find((r) => error.message.includes(r)) ?? reasons[0] : undefined;
}

async function membersOf(ideaId: string) {
  const { sb } = await ctx();
  const [{ data: rows }, { data: idea }] = await Promise.all([
    sb.from("memberships").select("role, skill, joined_at, left_at, vested_weeks, vested_pct, leave_reason, user:profiles(id, name, avatar_url)").eq("idea_id", ideaId),
    sb.from("ideas").select("slug, invite_code, paused_days, spots:idea_spots(filled_by)").eq("id", ideaId).single(),
  ]);
  const active = (rows ?? []).filter((r) => !r.left_at);
  const departed: DepartedMember[] = (rows ?? []).filter((r) => r.left_at).map((r) => ({
    user: person(r.user as Row)!, skill: r.skill, leftAt: r.left_at, vestedWeeks: r.vested_weeks ?? 0, vestedPct: Number(r.vested_pct ?? 0), reason: r.leave_reason,
  }));
  const each = splitEquity(active.length, departed.map((d) => d.vestedPct));
  const members: TeamMember[] = active.map((r) => ({ user: person(r.user as Row)!, role: r.role, skill: r.skill, joinedAt: r.joined_at, equityPct: each }));
  return { members, departed, idea: idea as Row, each };
}

export const supabaseProjects: ProjectsSource = {
  // ───────── tasks
  async createTask(input) {
    const { sb, id } = await ctx();
    const { data } = await sb.from("tasks").insert({
      idea_id: input.ideaId, week: input.week, title: input.title, owner_id: input.ownerId ?? id, hours: input.hours, due_on: input.dueOn,
      steps: input.steps.map((title) => ({ title, done: false })),
    }).select("*, owner:profiles(id, name, avatar_url)").single();
    const r = data as Row;
    return { id: r.id, ideaId: r.idea_id, week: r.week, title: r.title, owner: person(r.owner), ownerSkill: null, hours: Number(r.hours), dueOn: r.due_on, status: r.status, late: false, steps: r.steps } satisfies Task;
  },
  async updateTask(taskId, patch) {
    const { sb } = await ctx();
    const row: Row = {};
    if (patch.title !== undefined) row.title = patch.title;
    if (patch.ownerId !== undefined) row.owner_id = patch.ownerId;
    if (patch.hours !== undefined) row.hours = patch.hours;
    if (patch.dueOn !== undefined) row.due_on = patch.dueOn;
    if (patch.week !== undefined) row.week = patch.week;
    if (patch.status !== undefined) row.status = patch.status;
    await sb.from("tasks").update(row).eq("id", taskId);
  },
  async deleteTask(taskId) {
    const { sb } = await ctx();
    await sb.from("tasks").delete().eq("id", taskId);
  },
  async toggleStep(taskId, index) {
    const { sb } = await ctx();
    const { data } = await sb.from("tasks").select("steps").eq("id", taskId).single();
    const steps = ((data?.steps ?? []) as { title: string; done: boolean }[]).map((s, i) => (i === index ? { ...s, done: !s.done } : s));
    await sb.from("tasks").update({ steps }).eq("id", taskId);
  },
  async addStep(taskId, title) {
    const { sb } = await ctx();
    const { data } = await sb.from("tasks").select("steps").eq("id", taskId).single();
    await sb.from("tasks").update({ steps: [...(data?.steps ?? []), { title, done: false }] }).eq("id", taskId);
  },

  // ───────── season + waves
  async seasonOverview() {
    const { sb } = await ctx();
    const { data: s } = await sb.from("seasons").select("*").order("starts_on", { ascending: false }).limit(1).maybeSingle();
    if (!s) return null;
    const [{ count: members }, { data: ideas }, { data: waves }] = await Promise.all([
      sb.from("profiles").select("id", { count: "exact", head: true }).not("onboarded_at", "is", null),
      sb.from("ideas").select("id, status, spots:idea_spots(filled_by)").eq("season_id", s.id).neq("status", "archived"),
      sb.from("waitlist").select("wave, status").not("wave", "is", null),
    ]);
    const list = (ideas ?? []) as Row[];
    const open = (i: Row) => (i.spots ?? []).filter((x: Row) => !x.filled_by).length;
    const byWave = new Map<number, Row[]>();
    (waves ?? []).forEach((w) => byWave.set(w.wave, [...(byWave.get(w.wave) ?? []), w]));
    const last = Math.max(0, ...byWave.keys());
    const waveList: Wave[] = [...byWave.entries()].sort(([a], [b]) => a - b).map(([n, rows]) => ({
      n, label: n === 1 ? `at ${SEASON_OPENS_AT} members · ${rows.length} people` : `week +${n - 1} · ${rows.length} people`, people: rows.length,
      status: rows.some((r) => r.status === "invited") ? "open" : "done",
    }));
    waveList.push({ n: last + 1, label: `week +${last} · ~${WAVE_SIZE} people`, people: WAVE_SIZE, status: "next" });
    return {
      season: { id: s.id, name: s.name, startsOn: s.starts_on, demoDay: s.demo_day, weeks: s.weeks, demoDayWeek: s.demo_day_week },
      started: new Date(s.starts_on) <= new Date(), membersIn: members ?? 0, opensAt: s.opens_when_waitlist ?? SEASON_OPENS_AT,
      ideasReady: list.length, teamsForming: list.filter((i) => open(i) > 0).length, fullTeams: list.filter((i) => open(i) === 0).length,
      openSpots: list.reduce((n, i) => n + open(i), 0), waves: waveList,
    };
  },

  // ───────── team
  async team(ideaId) {
    const { members, departed, idea } = await membersOf(ideaId);
    return { members, departed, inviteCode: idea?.invite_code ?? "", full: (idea?.spots ?? []).every((s: Row) => s.filled_by) };
  },
  async removePreview(ideaId, userId) {
    const { members, departed, idea, each } = await membersOf(ideaId);
    const m = members.find((x) => x.user.id === userId);
    return removePreview(each, m ? vestedWeeks(m.joinedAt, new Date(), idea?.paused_days ?? 0) : 0, members.length, departed.map((d) => d.vestedPct));
  },
  async removeMember(ideaId, userId, reason: RemoveReason) {
    const before = await supabaseProjects.removePreview(ideaId, userId);
    const { sb } = await ctx();
    const { error } = await sb.rpc("remove_member", { p_idea: ideaId, p_user: userId, p_reason: reason });
    if (error) throw new Error(error.message);
    return before;
  },
  async leaveProject(ideaId) {
    const { sb, id } = await ctx();
    const before = await supabaseProjects.removePreview(ideaId, id!);
    await sb.rpc("remove_member", { p_idea: ideaId, p_user: id, p_reason: "left" });
    return before;
  },
  async changeRole(ideaId, userId, skill) {
    const { sb } = await ctx();
    await sb.from("memberships").update({ skill }).eq("idea_id", ideaId).eq("user_id", userId); // RLS: owner policy below
    await sb.from("idea_spots").update({ skill }).eq("idea_id", ideaId).eq("filled_by", userId);
  },
  async fitSuggestions(ideaId) {
    const { sb, id } = await ctx();
    const { data: spots } = await sb.from("idea_spots").select("skill").eq("idea_id", ideaId).is("filled_by", null);
    const skills = (spots ?? []).map((s) => s.skill);
    if (!skills.length) return [];
    const { data } = await sb.from("profiles").select("id, name, avatar_url, city, skills, hours").overlaps("skills", skills).neq("id", id!).limit(12);
    return (data ?? []).slice(0, 3).map((p, i) => ({ user: person(p)!, skill: (p.skills as string[]).find((s) => skills.includes(s)) as never, city: p.city ?? "remote", fitPct: 92 - i * 5 }));
  },
  async inviteToSpot(ideaId, userIds) {
    const { sb } = await ctx();
    await sb.from("spot_invites").upsert(userIds.map((user_id) => ({ idea_id: ideaId, user_id })));
  },
  async applicants(ideaId) {
    const { sb } = await ctx();
    const { data } = await sb.from("join_requests").select("id, skill, fit, created_at, expires_at, user:profiles(id, name, avatar_url, hours)")
      .eq("idea_id", ideaId).eq("status", "pending").gt("expires_at", new Date().toISOString()).order("fit", { ascending: false });
    return (data ?? []).map((r: Row): Applicant => ({
      id: r.id, user: person(r.user)!, skill: r.skill, hours: r.user?.hours ?? null, meta: `${r.skill} · ${r.user?.hours ?? "?"} h/week`,
      fitPct: r.fit ?? 80, createdAt: r.created_at, expiresAt: r.expires_at,
    }));
  },
  async decideApplicant(applicantId, accept) {
    const { sb } = await ctx();
    const { error } = await sb.rpc("decide_request", { p_request: applicantId, p_accept: accept });
    return error ? { ok: false, reason: fail(error, ["spot_taken", "not_leader"]) as "spot_taken" | "not_leader" } : { ok: true };
  },
  async pauseProject(ideaId, weeks, note) {
    const { sb } = await ctx();
    const { error } = await sb.rpc("pause_idea", { p_idea: ideaId, p_weeks: weeks, p_note: note });
    return error ? { ok: false, reason: fail(error, ["limit", "not_leader"]) as "limit" | "not_leader" } : { ok: true };
  },
  async resumeProject(ideaId) {
    const { sb } = await ctx();
    await sb.rpc("resume_idea", { p_idea: ideaId });
  },
  async closeProject(ideaId, note) {
    const { sb } = await ctx();
    await sb.rpc("close_idea", { p_idea: ideaId, p_note: note });
  },
  async updateIdea(ideaId, patch) {
    const { sb } = await ctx();
    await sb.from("ideas").update({ ...patch, edited_at: new Date().toISOString() }).eq("id", ideaId);
  },

  // ───────── demo day
  async demoDay(ideaId) {
    const { sb } = await ctx();
    const { data: idea } = await sb.from("ideas").select("id, season:seasons(*)").eq("id", ideaId).single();
    const s = (idea as Row).season as Row;
    const { data: booked } = await sb.from("demo_slots").select("starts_at, idea:ideas(id, title)").eq("season_id", s.id);
    const [h, m] = String(s.demo_starts_at ?? "18:00").split(":").map(Number);
    const slots = Array.from({ length: 12 }, (_, k) => {
      const t = h * 60 + m + k * SLOT_MINUTES;
      const time = `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
      const b = (booked ?? []).find((x: Row) => String(x.starts_at).startsWith(time)) as Row | undefined;
      return { time, ideaId: b?.idea?.id ?? null, ideaTitle: b?.idea?.title ?? null };
    });
    const season = { id: s.id, name: s.name, startsOn: s.starts_on, demoDay: s.demo_day, weeks: s.weeks, demoDayWeek: s.demo_day_week };
    return {
      date: s.demo_day, week: seasonLength(season), tz: "lisbon", slotMinutes: SLOT_MINUTES, slots,
      mySlot: slots.find((x) => x.ideaId === ideaId)?.time ?? null, changeableUntilWeek: SLOTS_CHANGEABLE_UNTIL_WEEK,
      live: new Date().toISOString().slice(0, 10) === s.demo_day, watching: 0,
    };
  },
  async bookDemoSlot(ideaId, time) {
    const { sb } = await ctx();
    const { error } = await sb.rpc("book_demo_slot", { p_idea: ideaId, p_time: time });
    return error ? { ok: false, reason: fail(error, ["taken", "locked"]) as "taken" | "locked" } : { ok: true };
  },

  // ───────── after demo day
  async wrapped(ideaId) {
    const { sb } = await ctx();
    const [{ data: idea }, { count: done }, { count: seals }] = await Promise.all([
      sb.from("ideas").select("paused_days, season:seasons(*)").eq("id", ideaId).single(),
      sb.from("tasks").select("id", { count: "exact", head: true }).eq("idea_id", ideaId).eq("status", "done"),
      sb.from("seals").select("code", { count: "exact", head: true }).eq("idea_id", ideaId),
    ]);
    const s = (idea as Row)?.season as Row;
    const season = s ? { id: s.id, name: s.name, startsOn: s.starts_on, demoDay: s.demo_day, weeks: s.weeks, demoDayWeek: s.demo_day_week } : null;
    const weeks = seasonLength(season);
    const elapsed = s ? Math.floor((Date.now() - new Date(s.starts_on).getTime()) / 864e5 / 7) + 1 : 0;
    return { weeks, weeksDone: Math.min(weeks, elapsed), tasksDone: done ?? 0, seals: seals ?? 0, reachedDemoDay: !!s && new Date(s.demo_day) <= new Date() };
  },
  async nextVote(ideaId) {
    const { sb } = await ctx();
    const { data: v } = await sb.from("next_votes").select("*, proposer:profiles!next_votes_proposed_by_fkey(id, name, avatar_url)")
      .eq("idea_id", ideaId).order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (!v) return null;
    const [{ data: ballots }, { members }] = await Promise.all([
      sb.from("next_ballots").select("user_id, yes").eq("vote_id", v.id),
      membersOf(ideaId),
    ]);
    const list: Ballot[] = members.map((m) => {
      const b = (ballots ?? []).find((x) => x.user_id === m.user.id);
      return { user: m.user, vote: b ? (b.yes ? "yes" : "no") : null };
    });
    const out: NextVote = { id: v.id, choice: v.choice, proposedBy: person(v.proposer)!, closesAt: v.closes_at, ballots: list, result: "pending" };
    out.result = v.result ?? tally(v.choice, list, new Date(v.closes_at) <= new Date());
    return out;
  },
  async proposeNext(ideaId, choice) {
    const { sb } = await ctx();
    await sb.rpc("propose_next", { p_idea: ideaId, p_choice: choice });
  },
  async castVote(ideaId, yes) {
    const { sb } = await ctx();
    await sb.rpc("cast_vote", { p_idea: ideaId, p_yes: yes });
  },

  // ───────── safety
  async person(userId) {
    const { sb, id } = await ctx();
    const [{ data: p }, { count }, { data: b }] = await Promise.all([
      sb.from("profiles").select("id, name, avatar_url, skills, city").eq("id", userId).maybeSingle(),
      sb.from("memberships").select("idea_id", { count: "exact", head: true }).eq("user_id", userId),
      sb.from("blocks").select("blocked_id").eq("user_id", id!).eq("blocked_id", userId).maybeSingle(),
    ]);
    return p ? { user: person(p)!, skills: p.skills ?? [], city: p.city, projects: count ?? 0, blocked: !!b } : null;
  },
  async report(input) {
    const { sb, id } = await ctx();
    const { data, error } = await sb.from("reports").insert({
      reporter_id: id, target_user: input.targetUser ?? null, target_idea: input.targetIdea ?? null,
      target_message: input.targetMessage ?? null, reason: input.reason, details: input.details || null,
    }).select("ref").single();
    if (error) throw new Error("report_failed"); // never tell someone a report was sent when it wasn't
    return { ref: `R-${data.ref}` };
  },
  async block(userId) {
    const { sb, id } = await ctx();
    await sb.from("blocks").upsert({ user_id: id, blocked_id: userId });
  },
  async unblock(userId) {
    const { sb, id } = await ctx();
    await sb.from("blocks").delete().eq("user_id", id!).eq("blocked_id", userId);
  },
  async blockedIds() {
    const { sb, id } = await ctx();
    const { data } = await sb.from("blocks").select("blocked_id").eq("user_id", id!);
    return (data ?? []).map((b) => b.blocked_id);
  },
  async teamProblem(ideaId, kind, note) {
    const { sb } = await ctx();
    await sb.rpc("team_problem", { p_idea: ideaId, p_kind: kind, p_note: note });
  },
};
