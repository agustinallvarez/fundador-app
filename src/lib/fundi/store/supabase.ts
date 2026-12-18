import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabaseSource } from "../../data/supabase";
import { createClient, createServiceClient } from "../../supabase/server";
import type { FundiEvent, Idea, Task } from "../../types";
import { addDays, isoDate } from "../engine";
import type { FundiProject, FundiSettings, Milestone } from "../types";
import type { FundiStore } from "./source";

type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

async function me() {
  const sb = await createClient();
  const { data } = await sb.auth.getUser();
  return { sb, id: data.user?.id ?? null };
}

const toEvent = (e: Row): FundiEvent & { userId: string | null } => ({
  id: e.id, ideaId: e.idea_id, userId: e.user_id, kind: e.kind, title: e.title, body: e.body,
  needsAction: e.needs_action && !e.resolved_at, createdAt: e.created_at, payload: e.payload,
});

/** Loads the rest of a project with a given client (user client for screens, service client for cron). */
async function hydrate(sb: SupabaseClient, idea: Idea, tasks: Task[]): Promise<FundiProject> {
  const ids = idea.members.map((m) => m.user.id);
  const [{ data: checkins }, { data: profs }, { data: settings }, { data: roadmap }] = await Promise.all([
    sb.from("checkins").select("user_id, week, feeling, stuck, created_at").eq("idea_id", idea.id),
    sb.from("profiles").select("id, plan, hours").in("id", ids),
    sb.from("idea_fundi_settings").select("*").eq("idea_id", idea.id).maybeSingle(),
    sb.from("idea_roadmaps").select("*").eq("idea_id", idea.id).maybeSingle(),
  ]);
  const prof = new Map((profs ?? []).map((p: Row) => [p.id, p]));
  return {
    idea,
    tasks,
    checkins: (checkins ?? []).map((c: Row) => ({ userId: c.user_id, week: c.week, feeling: c.feeling, stuck: c.stuck ?? "", createdAt: c.created_at })),
    leader: { ...idea.owner, plan: prof.get(idea.owner.id)?.plan ?? "none" },
    memberHours: Object.fromEntries(ids.map((id) => [id, prof.get(id)?.hours ?? null])),
    settings: settings ? { mondayPlan: settings.monday_plan, fridayRecap: settings.friday_recap, checkinsInChat: settings.checkins_in_chat } : { mondayPlan: true, fridayRecap: true, checkinsInChat: false },
    roadmap: roadmap ? { ideaId: idea.id, weeks: roadmap.weeks, milestones: roadmap.milestones, approvedAt: roadmap.approved_at, createdAt: roadmap.created_at } : null,
  };
}

async function memberProject(match: (i: Idea) => boolean) {
  const { sb, id } = await me();
  if (!id) return null;
  const idea = (await supabaseSource.myProjects()).find(match);
  if (!idea) return null;
  return hydrate(sb, idea, await supabaseSource.tasks(idea.id));
}

async function assertMember(ideaId: string) {
  const p = await memberProject((i) => i.id === ideaId);
  if (!p) throw new Error("not a member");
  return p;
}

export const supabaseFundi: FundiStore = {
  project: (ideaId) => memberProject((i) => i.id === ideaId),
  projectBySlug: (slug) => memberProject((i) => i.slug === slug),

  async projectsForTick() {
    const sb = createServiceClient();
    const { data } = await sb.from("ideas")
      .select(`id, slug, title, pitch, city, remote_ok, status, created_at, owner_id,
        owner:profiles!ideas_owner_id_fkey(id, name, avatar_url), season:seasons(*),
        members:memberships(role, skill, left_at, user:profiles(id, name, avatar_url))`)
      .eq("status", "active");
    const today = isoDate(new Date());
    const out: FundiProject[] = [];
    for (const r of data ?? []) {
      const idea: Idea = {
        id: r.id, slug: r.slug, title: r.title, pitch: r.pitch, city: r.city, remoteOk: r.remote_ok, status: r.status, createdAt: r.created_at,
        owner: { id: (r.owner as Row).id, name: (r.owner as Row).name, avatarUrl: (r.owner as Row).avatar_url },
        season: r.season ? { id: (r.season as Row).id, name: (r.season as Row).name, startsOn: (r.season as Row).starts_on, demoDay: (r.season as Row).demo_day, weeks: (r.season as Row).weeks } : null,
        spots: [], plan: [],
        members: ((r.members as Row[]) ?? []).filter((m) => !m.left_at).map((m) => ({ user: { id: m.user.id, name: m.user.name, avatarUrl: m.user.avatar_url }, role: m.role, skill: m.skill })),
      };
      const { data: t } = await sb.from("tasks").select("*, owner:profiles(id, name, avatar_url)").eq("idea_id", idea.id);
      const tasks: Task[] = (t ?? []).map((x: Row) => ({
        id: x.id, ideaId: x.idea_id, week: x.week, title: x.title, owner: x.owner ? { id: x.owner.id, name: x.owner.name, avatarUrl: x.owner.avatar_url } : null,
        ownerSkill: null, hours: Number(x.hours), dueOn: x.due_on, status: x.status, late: x.status === "todo" && !!x.due_on && x.due_on < today, steps: x.steps ?? [],
      }));
      out.push(await hydrate(sb, idea, tasks));
    }
    return out;
  },

  async feed(ideaId) {
    const { sb, id } = await me();
    let q = sb.from("fundi_events").select("*").or(`user_id.is.null,user_id.eq.${id}`).order("created_at", { ascending: false }).limit(60);
    if (ideaId) q = q.eq("idea_id", ideaId);
    const { data } = await q;
    return (data ?? []).map(toEvent);
  },
  async event(eventId) {
    const { sb } = await me();
    const { data } = await sb.from("fundi_events").select("*").eq("id", eventId).maybeSingle();
    return data ? toEvent(data) : null;
  },
  async addEvents(events) {
    if (!events.length) return 0;
    const sb = createServiceClient();
    const rows = events.map((e) => ({ idea_id: e.ideaId, user_id: e.userId ?? null, kind: e.kind, title: e.title, body: e.body, needs_action: e.needsAction, payload: e.payload ?? {}, dedupe_key: e.dedupeKey ?? null }));
    const { data } = await sb.from("fundi_events").upsert(rows, { onConflict: "dedupe_key", ignoreDuplicates: true }).select("id");
    // fan out to the inbox: the notifications module owns delivery (push/email)
    const notify = events.filter((e) => e.needsAction || e.kind === "plan" || e.kind === "recap");
    if (notify.length) {
      const ideaIds = [...new Set(notify.map((e) => e.ideaId).filter(Boolean))] as string[];
      const { data: mem } = await sb.from("memberships").select("idea_id, user_id").in("idea_id", ideaIds).is("left_at", null);
      const { data: ideas } = await sb.from("ideas").select("id, slug").in("id", ideaIds);
      const slug = new Map((ideas ?? []).map((i: Row) => [i.id, i.slug]));
      const notes = notify.flatMap((e) =>
        (mem ?? []).filter((m: Row) => m.idea_id === e.ideaId && (!e.userId || e.userId === m.user_id))
          .map((m: Row) => ({ user_id: m.user_id, kind: "fundi", title: e.title ?? "fundi", body: e.body, href: `/fundi?team=${slug.get(e.ideaId!) ?? ""}` })),
      );
      if (notes.length) await sb.from("notifications").insert(notes);
    }
    return data?.length ?? 0;
  },
  async resolve(eventId, choice) {
    const { sb } = await me();
    const { data } = await sb.from("fundi_events").select("payload").eq("id", eventId).maybeSingle();
    await sb.from("fundi_events").update({ resolved_at: new Date().toISOString(), payload: { ...(data?.payload ?? {}), choice: choice ?? null } }).eq("id", eventId);
  },

  async applyChanges(ideaId, changes) {
    await assertMember(ideaId);
    const sb = createServiceClient();
    for (const c of changes) {
      if (c.op === "create") {
        await sb.from("tasks").insert({ idea_id: ideaId, title: c.title, owner_id: c.ownerId, week: c.week, hours: c.hours, due_on: c.due ?? null, created_by_fundi: true });
        continue;
      }
      const { data: t } = await sb.from("tasks").select("*").eq("id", c.taskId).eq("idea_id", ideaId).maybeSingle();
      if (!t) continue;
      if (c.op === "move") {
        const due = c.toDue ?? (c.toWeek && t.due_on ? addDays(t.due_on, 7 * (c.toWeek - t.week)) : t.due_on);
        await sb.from("tasks").update({ week: c.toWeek ?? t.week, due_on: due }).eq("id", t.id);
      } else if (c.op === "reassign") await sb.from("tasks").update({ owner_id: c.toUserId }).eq("id", t.id);
      else if (c.op === "resize") await sb.from("tasks").update({ hours: c.hours }).eq("id", t.id);
      else if (c.op === "cut") await sb.from("tasks").update({ status: "moved" }).eq("id", t.id);
      else if (c.op === "split") {
        const [first, ...rest] = c.parts;
        if (first) await sb.from("tasks").update({ title: first.title, hours: first.hours, owner_id: first.ownerId, ...(first.due ? { due_on: first.due } : {}) }).eq("id", t.id);
        if (rest.length) await sb.from("tasks").insert(rest.map((p) => ({ idea_id: ideaId, title: p.title, owner_id: p.ownerId, week: t.week, hours: p.hours, due_on: p.due ?? t.due_on, created_by_fundi: true })));
      }
    }
  },
  async saveRoadmap(ideaId, milestones: Milestone[], weeks, approved) {
    const { sb } = await me();
    await sb.from("idea_roadmaps").upsert({ idea_id: ideaId, milestones, weeks, updated_at: new Date().toISOString(), ...(approved ? { approved_at: new Date().toISOString() } : {}) });
  },
  async saveSettings(ideaId, s: FundiSettings) {
    const { sb } = await me();
    await sb.from("idea_fundi_settings").upsert({ idea_id: ideaId, monday_plan: s.mondayPlan, friday_recap: s.fridayRecap, checkins_in_chat: s.checkinsInChat, updated_at: new Date().toISOString() });
  },
  async say(ideaId, body) {
    await createServiceClient().from("messages").insert({ idea_id: ideaId, user_id: null, body });
  },

  async interview(ideaId) {
    const { sb } = await me();
    const { data } = await sb.from("fundi_interviews").select("*").eq("idea_id", ideaId).maybeSingle();
    return data ? { id: data.id, ideaId: data.idea_id, turns: data.turns, doneAt: data.done_at } : null;
  },
  async saveInterview(ideaId, turns, done) {
    const { sb, id } = await me();
    await sb.from("fundi_interviews").upsert({ idea_id: ideaId, user_id: id, turns, ...(done ? { done_at: new Date().toISOString() } : {}) }, { onConflict: "idea_id" });
  },

  async asksSince(iso) {
    const { sb, id } = await me();
    const { count } = await sb.from("fundi_asks").select("id", { count: "exact", head: true }).eq("user_id", id!).gte("created_at", iso);
    return count ?? 0;
  },
  async logAsk(ideaId) {
    const { sb, id } = await me();
    await sb.from("fundi_asks").insert({ user_id: id, idea_id: ideaId });
  },
};
