import "server-only";
import { createClient, createServiceClient } from "../supabase/server";
import { SITE_URL } from "../env";
import { cancelExternal, syncConfirmed, type SyncIO } from "../meetings/sync";
import { isFirstCall, isSafeUrl, setMessage } from "../meetings/rules";
import type { Tokens } from "../meetings/providers";
import type { CalendarAccount, Meeting } from "../meetings/types";
import type { MeetingsSource } from "./meetings-source";

type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const person = (p: Row | null, id: string) => (p ? { id: p.id, name: p.name, avatarUrl: p.avatar_url } : { id, name: "someone", avatarUrl: null });

async function ctx() {
  const sb = await createClient();
  const { data } = await sb.auth.getUser();
  return { sb, id: data.user?.id ?? null };
}

const SELECT = "*, options:meeting_options(id, starts_at), answers:meeting_answers(user_id, option_ids), creator:profiles!meetings_created_by_fkey(id, name, avatar_url)";

/** rows → Meeting, given the team's active members (people who left don't count as answers) */
function toMeeting(r: Row, members: Row[]): Meeting {
  const p = (id: string) => person(members.find((m) => m.id === id) ?? null, id);
  const active = new Set(members.map((m) => m.id));
  const answers = ((r.answers ?? []) as Row[]).filter((a) => active.has(a.user_id));
  return {
    id: r.id, ideaId: r.idea_id, title: r.title, note: r.note, durationMin: r.duration_min, provider: r.provider, joinUrl: r.join_url,
    status: r.status, startsAt: r.starts_at, createdBy: person(r.creator, r.created_by), createdAt: r.created_at, tz: r.tz,
    options: ((r.options ?? []) as Row[]).sort((a, b) => a.starts_at.localeCompare(b.starts_at)).map((o) => ({
      id: o.id, startsAt: o.starts_at, yes: answers.filter((a) => (a.option_ids as string[]).includes(o.id)).map((a) => p(a.user_id)),
    })),
    answered: answers.map((a) => a.user_id),
    calendarSynced: r.calendar_synced,
  };
}

async function activeMembers(sb: Awaited<ReturnType<typeof createClient>> | ReturnType<typeof createServiceClient>, ideaId: string) {
  const { data } = await sb.from("memberships").select("user:profiles(id, name, avatar_url)").eq("idea_id", ideaId).is("left_at", null);
  return (data ?? []).map((r) => r.user as unknown as Row).filter(Boolean);
}

/** Tokens of one user, through the service client (the api roles can't read them). */
function io(userId: string): SyncIO {
  const admin = createServiceClient();
  return {
    async tokens(account) {
      const { data } = await admin.from("calendar_connections").select("*").eq("user_id", userId).eq("account", account).maybeSingle();
      return data ? { accessToken: data.access_token, refreshToken: data.refresh_token, expiresAt: data.expires_at, email: data.email } : null;
    },
    async saveTokens(account, t) {
      await admin.from("calendar_connections").update({ access_token: t.accessToken, refresh_token: t.refreshToken, expires_at: t.expiresAt, updated_at: new Date().toISOString() })
        .eq("user_id", userId).eq("account", account);
    },
  };
}

/** After a time is set: call link + calendar invite from the organizer's account. Never throws. */
async function afterConfirm(meetingId: string): Promise<string | null> {
  try {
    const admin = createServiceClient();
    const { data: r } = await admin.from("meetings").select(`${SELECT}, idea:ideas(slug, title)`).eq("id", meetingId).single();
    if (!r || r.status !== "confirmed") return null;
    const members = await activeMembers(admin, r.idea_id);
    const m = toMeeting(r, members);
    const emails = (await Promise.all(members.filter((x) => x.id !== r.created_by).map(async (x) => (await admin.auth.admin.getUserById(x.id)).data.user?.email)))
      .filter((e): e is string => !!e);
    const idea = r.idea as Row;
    const res = await syncConfirmed({ ...m, slug: idea.slug, projectTitle: idea.title, projectUrl: `${SITE_URL}/projects/${idea.slug}/meetings/${m.id}` }, emails, io(r.created_by));
    await admin.from("meetings").update({ join_url: res.joinUrl, calendar_synced: res.calendarSynced, external: res.external }).eq("id", meetingId);
    const { data: others } = await admin.from("meetings").select("id, status, starts_at, created_at").eq("idea_id", r.idea_id);
    const first = isFirstCall(m, (others ?? []).map((x) => ({ id: x.id, status: x.status, startsAt: x.starts_at, createdAt: x.created_at })));
    const when = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: m.tz }).format(new Date(m.startsAt!)).toLowerCase();
    const zone = (m.tz.split("/").pop() ?? m.tz).replace(/_/g, " ").toLowerCase();
    await admin.from("messages").insert({ idea_id: r.idea_id, user_id: null, body: setMessage(m.title, `${when} ${zone} time`, res.joinUrl, first) });
    return res.warning;
  } catch {
    return null;
  }
}

export const supabaseMeetings: MeetingsSource = {
  async meetings(ideaId) {
    const { sb } = await ctx();
    const [{ data }, members] = await Promise.all([
      sb.from("meetings").select(SELECT).eq("idea_id", ideaId).order("created_at", { ascending: false }).limit(50),
      activeMembers(sb, ideaId),
    ]);
    return (data ?? []).map((r) => toMeeting(r, members));
  },
  async meeting(id) {
    const { sb } = await ctx();
    const { data } = await sb.from("meetings").select(SELECT).eq("id", id).maybeSingle();
    if (!data) return null;
    return toMeeting(data, await activeMembers(sb, data.idea_id));
  },
  async createMeeting(input) {
    const { sb } = await ctx();
    const { data: id, error } = await sb.rpc("create_meeting", {
      p_idea: input.ideaId, p_title: input.title, p_note: input.note ?? "", p_duration: input.durationMin, p_provider: input.provider,
      p_link: isSafeUrl(input.link) ? input.link : null, p_options: input.options, p_tz: input.tz,
    });
    if (error) throw new Error(error.message);
    const confirmed = input.options.length === 1;
    return { id: id as string, confirmed, warning: confirmed ? await afterConfirm(id as string) : null };
  },
  async answerMeeting(id, optionIds) {
    const { sb } = await ctx();
    const { data, error } = await sb.rpc("answer_meeting", { p_meeting: id, p_options: optionIds });
    if (error) throw new Error(error.message);
    const confirmed = data === "confirmed";
    return { confirmed, warning: confirmed ? await afterConfirm(id) : null };
  },
  async confirmMeeting(id, optionId) {
    const { sb } = await ctx();
    const { error } = await sb.rpc("confirm_meeting", { p_meeting: id, p_option: optionId });
    if (error) return { ok: false };
    return { ok: true, warning: await afterConfirm(id) };
  },
  async cancelMeeting(id) {
    const { sb } = await ctx();
    const { error } = await sb.rpc("cancel_meeting", { p_meeting: id });
    if (error) throw new Error(error.message);
    try {
      const admin = createServiceClient();
      const { data } = await admin.from("meetings").select("created_by, external").eq("id", id).single();
      if (data && Object.keys(data.external ?? {}).length) await cancelExternal(data.external, io(data.created_by));
    } catch { /* the meeting is canceled in fundador either way */ }
  },

  async calendarConnections() {
    const { sb } = await ctx();
    const { data } = await sb.rpc("my_calendar_connections");
    return ((data ?? []) as Row[]).map((r) => ({ account: r.account as CalendarAccount, email: r.email }));
  },
  async saveCalendarConnection(account, t: Tokens) {
    const { id } = await ctx();
    if (!id) throw new Error("signed out");
    const admin = createServiceClient();
    const { error } = await admin.from("calendar_connections").upsert({
      user_id: id, account, email: t.email, access_token: t.accessToken, refresh_token: t.refreshToken, expires_at: t.expiresAt, updated_at: new Date().toISOString(),
    });
    if (error) throw new Error(error.message);
  },
  async disconnectCalendar(account) {
    const { sb } = await ctx();
    await sb.rpc("disconnect_calendar", { p_account: account });
  },
  async calendarFeedToken() {
    const { sb } = await ctx();
    const { data, error } = await sb.rpc("my_calendar_feed");
    if (error) throw new Error(error.message);
    return data as string;
  },
  async feedMeetings(token) {
    if (!/^[a-f0-9]{32,80}$/.test(token)) return null;
    const admin = createServiceClient();
    const { data: feed } = await admin.from("calendar_feeds").select("user_id").eq("token", token).maybeSingle();
    if (!feed) return null;
    const { data: mine } = await admin.from("memberships").select("idea_id").eq("user_id", feed.user_id).is("left_at", null);
    const ids = (mine ?? []).map((r) => r.idea_id);
    if (!ids.length) return [];
    const since = new Date(Date.now() - 30 * 86_400_000).toISOString();
    const { data } = await admin.from("meetings").select(`${SELECT}, idea:ideas(slug, title)`).in("idea_id", ids).neq("status", "polling")
      .gte("starts_at", since).order("starts_at").limit(200);
    return (data ?? []).map((r) => ({ ...toMeeting(r, []), projectTitle: (r.idea as Row).title, slug: (r.idea as Row).slug }));
  },
};
