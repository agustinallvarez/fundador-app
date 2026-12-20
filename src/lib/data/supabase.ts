import "server-only";
import { createClient } from "../supabase/server";
import type { Idea, Profile, Season, Task } from "../types";
import type { DataSource } from "./source";
import { liveBilling } from "../billing/live";
import { supabaseProjects } from "./supabase-projects";
import { supabaseInbox } from "./supabase-inbox";
import { supabaseMeetings } from "./supabase-meetings";

type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const person = (p: Row | null) => (p ? { id: p.id, name: p.name, avatarUrl: p.avatar_url } : null);

const IDEA_SELECT = `
  id, slug, title, pitch, city, remote_ok, status, created_at, approval, paused_until, paused_days, pause_note, closed_at, edited_at,
  owner:profiles!ideas_owner_id_fkey(id, name, avatar_url),
  season:seasons(*),
  spots:idea_spots(id, skill, filled:profiles(id, name, avatar_url)),
  members:memberships(role, skill, left_at, user:profiles(id, name, avatar_url))`;

function toSeason(s: Row | null): Season | null {
  return s ? { id: s.id, name: s.name, startsOn: s.starts_on, demoDay: s.demo_day, weeks: s.weeks, demoDayWeek: s.demo_day_week ?? undefined } : null;
}
function toIdea(r: Row): Idea {
  return {
    id: r.id, slug: r.slug, title: r.title, pitch: r.pitch, city: r.city, remoteOk: r.remote_ok, status: r.status,
    owner: person(r.owner)!,
    season: toSeason(r.season),
    spots: (r.spots ?? []).map((s: Row) => ({ id: s.id, skill: s.skill, filledBy: person(s.filled) })),
    members: (r.members ?? []).filter((m: Row) => !m.left_at).map((m: Row) => ({ user: person(m.user)!, role: m.role, skill: m.skill })),
    plan: [{ week: 1, title: "brand + landing" }, { week: 3, title: "first 10 customers" }, { week: 9, title: "test with real users" }, { week: 12, title: "demo rehearsal" }],
    createdAt: r.created_at,
    approval: r.approval ?? false, pausedUntil: r.paused_until ?? null, pausedDays: r.paused_days ?? 0, pauseNote: r.pause_note ?? null,
    closedAt: r.closed_at ?? null, editedAt: r.edited_at ?? null,
  };
}
function toTask(r: Row): Task {
  const today = new Date().toISOString().slice(0, 10);
  return {
    id: r.id, ideaId: r.idea_id, week: r.week, title: r.title, owner: person(r.owner), ownerSkill: r.skill ?? null,
    hours: Number(r.hours), dueOn: r.due_on, status: r.status, late: r.status === "todo" && !!r.due_on && r.due_on < today,
    steps: r.steps ?? [],
  };
}

async function uid() {
  const sb = await createClient();
  const { data } = await sb.auth.getUser();
  return { sb, id: data.user?.id ?? null };
}

// email, stripe_customer_id and trial_used are server-only (migration 0012)
const VIEWER_COLUMNS = "id, name, handle, avatar_url, city, skills, hours, plan, founding_number, onboarded_at, is_adult";

export const supabaseSource: DataSource = {
  ...supabaseProjects,
  ...supabaseMeetings,
  async viewer() {
    const { sb, id } = await uid();
    if (!id) return null;
    const { data: p } = await sb.from("profiles").select(VIEWER_COLUMNS).eq("id", id).single();
    if (!p) return null;
    const { data: sub } = await sb.from("subscriptions").select("trial_ends_at").eq("user_id", id).in("status", ["trialing", "active"]).maybeSingle();
    const profile: Profile = {
      id: p.id, name: p.name, handle: p.handle ?? "", avatarUrl: p.avatar_url, city: p.city, skills: p.skills, hours: p.hours,
      plan: p.plan, trialEndsAt: sub?.trial_ends_at ?? null, foundingNumber: p.founding_number, onboarded: !!p.onboarded_at,
      isAdult: !!p.is_adult,
    };
    return profile;
  },
  async saveOnboarding(input) {
    const { sb, id } = await uid();
    await sb.from("profiles").update({
      skills: input.skills, hours: input.hours, city: input.city, onboarded_at: new Date().toISOString(),
      ...(input.name ? { name: input.name } : {}),
    }).eq("id", id!);
  },

  async listIdeas(f = {}) {
    const { sb, id } = await uid();
    let q = sb.from("ideas").select(IDEA_SELECT).in("status", ["open", "forming"]).order("created_at", { ascending: false });
    if (f.city === "remote") q = q.eq("remote_ok", true);
    else if (f.city) q = q.eq("city", f.city);
    const { data } = await q;
    return (data ?? []).map(toIdea).filter(
      (i) => !i.members.some((m) => m.user.id === id) && (!f.skill || i.spots.some((s) => s.skill === f.skill && !s.filledBy)),
    );
  },
  async getIdea(slug) {
    const { sb } = await uid();
    const { data } = await sb.from("ideas").select(IDEA_SELECT).eq("slug", slug).maybeSingle();
    return data ? toIdea(data) : null;
  },
  async joinIdea(slug, skill) {
    const { sb } = await uid();
    const { data: idea } = await sb.from("ideas").select("id").eq("slug", slug).single();
    const { data, error } = await sb.rpc("join_idea", { p_idea: idea?.id, p_skill: skill });
    if (!error) return { ok: true, requested: data === "requested" };
    const reason = (["plan_required", "project_cap", "spot_taken"] as const).find((r) => error.message.includes(r)) ?? "spot_taken";
    return { ok: false, reason };
  },
  async postIdea(input) {
    const { sb, id } = await uid();
    const slug = `${input.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Math.random().toString(36).slice(2, 6)}`;
    const { data, error } = await sb.from("ideas").insert({ slug, owner_id: id, title: input.title, pitch: input.pitch, city: input.city, remote_ok: !input.city }).select("id").single();
    if (error || !data) return { ok: false, reason: "plan_required" };
    // the owner's membership is added by the idea_owner_membership trigger (0010)
    await sb.from("idea_spots").insert(input.spots.map((skill) => ({ idea_id: data.id, skill })));
    return { ok: true, slug };
  },

  async myProjects() {
    const { sb, id } = await uid();
    const { data: mine } = await sb.from("memberships").select("idea_id").eq("user_id", id!).is("left_at", null);
    if (!mine?.length) return [];
    const { data } = await sb.from("ideas").select(IDEA_SELECT).in("id", mine.map((m) => m.idea_id));
    return (data ?? []).map(toIdea);
  },
  async tasks(ideaId) {
    const { sb } = await uid();
    const { data } = await sb.from("tasks").select("*, owner:profiles(id, name, avatar_url)").eq("idea_id", ideaId).order("due_on");
    return (data ?? []).map(toTask);
  },
  async setTaskDone(taskId, done) {
    const { sb } = await uid();
    await sb.from("tasks").update({ status: done ? "done" : "todo", done_at: done ? new Date().toISOString() : null }).eq("id", taskId);
  },
  async messages(ideaId) {
    const { sb } = await uid();
    const { data } = await sb.from("messages").select("*, user:profiles(id, name, avatar_url)").eq("idea_id", ideaId).order("created_at");
    return (data ?? []).map((m) => ({ id: m.id, ideaId: m.idea_id, user: person(m.user), body: m.body, createdAt: m.created_at }));
  },
  async postMessage(ideaId, body) {
    const { sb, id } = await uid();
    await sb.from("messages").insert({ idea_id: ideaId, user_id: id, body });
  },
  async submitCheckin(input) {
    const { sb, id } = await uid();
    await sb.from("checkins").upsert({ idea_id: input.ideaId, user_id: id, week: input.week, feeling: input.feeling, stuck: input.stuck }, { onConflict: "idea_id,user_id,week" }); // sending again the same week updates it
  },

  async fundiFeed() {
    const { sb } = await uid();
    const { data } = await sb.from("fundi_events").select("*").order("created_at", { ascending: false }).limit(50);
    return (data ?? []).map((e) => ({ id: e.id, ideaId: e.idea_id, kind: e.kind, title: e.title, body: e.body, needsAction: e.needs_action && !e.resolved_at, createdAt: e.created_at, payload: e.payload }));
  },
  async resolveFundi(eventId, choice) {
    const { sb } = await uid();
    await sb.from("fundi_events").update({ resolved_at: new Date().toISOString(), payload: choice ? { choice } : undefined }).eq("id", eventId);
  },

  async notifications() {
    const { sb } = await uid();
    const { data } = await sb.from("notifications").select("*, actor:profiles!notifications_actor_id_fkey(id, name, avatar_url)")
      .order("created_at", { ascending: false }).limit(60);
    return (data ?? []).map((n) => ({
      id: n.id, kind: n.kind, title: n.title, body: n.body, href: n.href, read: !!n.read_at, createdAt: n.created_at,
      actor: person(n.actor), ideaId: n.idea_id, fundiKind: n.fundi_kind,
    }));
  },
  async markAllRead() {
    const { sb, id } = await uid();
    await sb.from("notifications").update({ read_at: new Date().toISOString() }).eq("user_id", id!).is("read_at", null);
  },

  async seals(userId) {
    const { sb } = await uid();
    const { data } = await sb.from("seals").select("code, serial, earned_at, idea:ideas(title)").eq("user_id", userId).order("earned_at", { ascending: false });
    const { SEALS, sealInfo } = await import("../seals");
    const earned = (data ?? []).map((s: Row) => {
      const { label, image } = sealInfo(s.code);
      return { label, image, code: s.code, serial: s.serial, ideaTitle: s.idea?.title ?? null, earnedAt: s.earned_at };
    });
    const locked = Object.entries(SEALS).filter(([c]) => !earned.some((e) => e.code === c)).map(([code, v]) => ({ code, label: v.label, image: v.image }));
    return { earned, locked };
  },
  ...supabaseInbox(uid),
  async waitlist() {
    const { sb, id } = await uid();
    const { data: w } = await sb.from("waitlist").select("*").eq("user_id", id!).maybeSingle();
    if (!w) return null;
    const { data: place } = await sb.rpc("my_waitlist_place"); // the view itself is server-only (0012)
    const { count: founding } = await sb.from("profiles").select("id", { count: "exact", head: true }).not("founding_number", "is", null);
    return {
      email: w.email, position: (place as number | null) ?? 0, refCode: w.ref_code, invites: [],
      foundingSpotsLeft: Math.max(0, 100 - (founding ?? 0)), nextWave: "", stats: { people: 0, ideas: 0, seasonStart: "" },
    };
  },
  billing: (opts) => liveBilling.read(opts),
};
