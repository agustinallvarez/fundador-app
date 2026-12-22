import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { badgeCopy, sealInfo } from "../seals";
import { DEFAULT_PREFS, type NotificationPrefs } from "../notify/types";
import type { DataSource } from "./source";

type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
type Uid = () => Promise<{ sb: SupabaseClient; id: string | null }>;
type InboxMethods = Pick<DataSource,
  "notificationPrefs" | "saveNotificationPrefs" | "savePushSubscription" | "markNotificationRead" | "pendingCelebration"
  | "markCelebrationSeen" | "sealDetail" | "publicPerson" | "awaySummary" | "confirmAdult">;

const person = (p: Row | null) => (p ? { id: p.id, name: p.name, avatarUrl: p.avatar_url } : null);

export function prefsFromRow(r: Row | null): NotificationPrefs {
  if (!r) return { ...DEFAULT_PREFS };
  return {
    mondayPlan: r.monday_plan, joins: r.joins, slipped: r.slipped, fridayRecap: r.friday_recap, demoDay: r.demo_day,
    newIdeas: r.new_ideas, quietOn: r.quiet_on, quietFrom: String(r.quiet_from).slice(0, 5), quietTo: String(r.quiet_to).slice(0, 5),
    tz: r.tz, emailDigest: r.email_digest, pushAsked: !!r.push_asked_at,
  };
}
function prefsToRow(p: Partial<NotificationPrefs>) {
  const map: Record<string, string> = {
    mondayPlan: "monday_plan", joins: "joins", slipped: "slipped", fridayRecap: "friday_recap", demoDay: "demo_day",
    newIdeas: "new_ideas", quietOn: "quiet_on", quietFrom: "quiet_from", quietTo: "quiet_to", tz: "tz", emailDigest: "email_digest",
  };
  const row: Row = {};
  for (const [k, v] of Object.entries(p)) if (map[k]) row[map[k]] = v;
  if (p.pushAsked) row.push_asked_at = new Date().toISOString();
  return row;
}

export function supabaseInbox(uid: Uid): InboxMethods {
  return {
    async notificationPrefs() {
      const { sb, id } = await uid();
      const { data } = await sb.from("notification_prefs").select("*").eq("user_id", id!).maybeSingle();
      return prefsFromRow(data);
    },
    async saveNotificationPrefs(patch) {
      const { sb, id } = await uid();
      await sb.from("notification_prefs").upsert({ user_id: id, ...prefsToRow(patch), updated_at: new Date().toISOString() });
    },
    async savePushSubscription(sub, removeEndpoint) {
      const { sb, id } = await uid();
      if (removeEndpoint) await sb.from("push_subscriptions").delete().eq("endpoint", removeEndpoint);
      if (sub) {
        await sb.from("push_subscriptions").upsert({ endpoint: sub.endpoint, user_id: id, p256dh: sub.keys.p256dh, auth: sub.keys.auth, user_agent: sub.userAgent ?? null });
      }
      await sb.from("notification_prefs").upsert({ user_id: id, push_asked_at: new Date().toISOString() });
    },
    async markNotificationRead(nid) {
      const { sb } = await uid();
      const { data } = await sb.from("notifications").update({ read_at: new Date().toISOString() }).eq("id", nid).select("href").maybeSingle();
      return data?.href ?? null;
    },

    async pendingCelebration() {
      const { sb, id } = await uid();
      const { data: seal } = await sb.from("seals").select("id, code, idea_id, idea:ideas(slug, title)").eq("user_id", id!).is("seen_at", null)
        .order("earned_at").limit(1).maybeSingle();
      if (seal) {
        const s = sealInfo(seal.code);
        const idea = seal.idea as Row | null;
        let owners: number | null = null;
        if (seal.idea_id) {
          const { data: eq } = await sb.from("idea_equity").select("owners").eq("idea_id", seal.idea_id).maybeSingle();
          owners = eq?.owners ?? null;
        }
        return { type: "seal", id: seal.id, code: seal.code, label: s.label, image: s.image, ideaTitle: idea?.title ?? null, ideaSlug: idea?.slug ?? null, owners };
      }
      const { data: badge } = await sb.from("badges").select("id, code, level").eq("user_id", id!).is("seen_at", null).order("earned_at").limit(1).maybeSingle();
      if (badge) {
        const c = badgeCopy(badge.code, badge.level);
        return { type: "badge", id: badge.id, code: badge.code, level: badge.level, title: c.title, body: c.body, levels: c.levels };
      }
      // nudges: max one a day
      const since = new Date(Date.now() - 864e5).toISOString();
      const { count } = await sb.from("nudges").select("id", { count: "exact", head: true }).eq("user_id", id!).gte("seen_at", since);
      if (count) return null;
      const { data: nudge } = await sb.from("nudges").select("id, title, body").eq("user_id", id!).is("seen_at", null).order("created_at").limit(1).maybeSingle();
      return nudge ? { type: "nudge", id: nudge.id, title: nudge.title, body: nudge.body } : null;
    },
    async markCelebrationSeen({ type, id: cid }) {
      const { sb } = await uid();
      const table = type === "seal" ? "seals" : type === "badge" ? "badges" : "nudges";
      await sb.from(table).update({ seen_at: new Date().toISOString() }).eq("id", cid);
    },

    async sealDetail(userId, code) {
      const { sb } = await uid();
      const { data: s } = await sb.from("seals").select("code, serial, earned_at, idea_id, idea:ideas(title)").eq("user_id", userId).eq("code", code)
        .order("earned_at").limit(1).maybeSingle();
      if (!s) return null;
      const info = sealInfo(code);
      let together: { id: string; name: string; avatarUrl: string | null }[] = [];
      if (s.idea_id) {
        const { data: mates } = await sb.from("seals").select("user:profiles(id, name, avatar_url)").eq("code", code).eq("idea_id", s.idea_id);
        together = (mates ?? []).map((m: Row) => person(m.user)!).filter(Boolean);
      }
      return {
        code, label: info.label, image: info.image, how: info.how, serial: s.serial,
        ideaTitle: (s.idea as Row | null)?.title ?? null, earnedAt: s.earned_at, together,
      };
    },
    async publicPerson(userId) {
      const { sb } = await uid();
      const { data: p } = await sb.from("profiles").select("id, name, avatar_url, city, skills, hours").eq("id", userId).maybeSingle();
      if (!p) return null;
      const { data: seals } = await sb.from("seals").select("code, serial, earned_at, idea:ideas(title)").eq("user_id", userId).order("earned_at", { ascending: false });
      return {
        id: p.id, name: p.name, avatarUrl: p.avatar_url, city: p.city, skills: p.skills, hours: p.hours,
        seals: (seals ?? []).map((s: Row) => ({ code: s.code, ...sealInfo(s.code), serial: s.serial, ideaTitle: s.idea?.title ?? null, earnedAt: s.earned_at })),
      };
    },
    async awaySummary(days) {
      const { sb, id } = await uid();
      const { data: me } = await sb.from("profiles").select("last_seen_at").eq("id", id!).single();
      const since = days ? new Date(Date.now() - days * 864e5).toISOString() : me?.last_seen_at ?? new Date(Date.now() - 7 * 864e5).toISOString();
      const daysAway = Math.max(1, Math.floor((Date.now() - new Date(since).getTime()) / 864e5));
      const { data: items } = await sb.from("notifications").select("kind, title, body").eq("user_id", id!).gte("created_at", since)
        .order("created_at", { ascending: false }).limit(20);
      const { data: mem } = await sb.from("memberships").select("idea:ideas(id, slug, title, status, season:seasons(starts_on))").eq("user_id", id!).is("left_at", null);
      const active = (mem ?? []).map((m: Row) => m.idea).find((i: Row) => i && ["active", "forming"].includes(i.status)) as Row | undefined;
      let project = null;
      if (active) {
        const start = active.season?.starts_on ? new Date(active.season.starts_on).getTime() : Date.now();
        const week = Math.max(1, Math.floor((Date.now() - start) / (7 * 864e5)) + 1);
        const { data: tasks } = await sb.from("tasks").select("title, status, owner_id").eq("idea_id", active.id).eq("week", week);
        const mine = (tasks ?? []).find((t: Row) => t.owner_id === id && t.status === "todo");
        const done = (tasks ?? []).filter((t: Row) => t.status === "done").length;
        project = { slug: active.slug, title: active.title, week, nextTask: mine?.title ?? null, progress: tasks?.length ? done / tasks.length : 0 };
      }
      const fundi = (items ?? []).filter((n: Row) => n.kind === "fundi").slice(0, 2).map((n: Row) => n.title.toLowerCase());
      const people = (items ?? []).filter((n: Row) => ["join", "mention", "task_late"].includes(n.kind)).slice(0, 2).map((n: Row) => n.title.toLowerCase());
      return {
        daysAway,
        lines: fundi.length ? `${fundi.join(". ")}.` : "the team kept moving. here's what needs you.",
        bullets: people.length ? people : project?.nextTask ? [`${project.nextTask} is yours`] : [],
        project,
      };
    },
    async confirmAdult() {
      const { sb, id } = await uid();
      if (id) await sb.from("profiles").update({ is_adult: true }).eq("id", id);
    },
  };
}
