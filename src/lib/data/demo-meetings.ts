import "server-only";
import { store } from "./demo-store";
import * as seed from "../demo/seed-meetings";
import { autoPick, isFirstCall, isSafeUrl, jitsiUrl, setMessage } from "../meetings/rules";
import type { DemoMeeting } from "../demo/seed-meetings";
import type { CalendarAccount, Meeting } from "../meetings/types";
import type { MeetingsSource } from "./meetings-source";

// In demo there is no oauth: "connect" just marks the account as connected and confirming makes a
// realistic-looking link, so the whole flow can be clicked through without keys.

const s = store as typeof store & { meetings?: DemoMeeting[]; calendars?: Partial<Record<CalendarAccount, string>>; feedToken?: string };
const list = () => (s.meetings ??= structuredClone(seed.meetings));
const cals = () => (s.calendars ??= {});
const viewerId = () => store.viewer.id;
const ideaOf = (id: string) => store.ideas.find((i) => i.id === id);
const membersOf = (ideaId: string) => ideaOf(ideaId)?.members.map((m) => m.user) ?? [];

function view(m: DemoMeeting): Meeting {
  const people = membersOf(m.ideaId);
  const p = (id: string) => people.find((x) => x.id === id) ?? { id, name: "someone", avatarUrl: null };
  return {
    id: m.id, ideaId: m.ideaId, title: m.title, note: m.note, durationMin: m.durationMin, provider: m.provider, joinUrl: m.joinUrl,
    status: m.status, startsAt: m.startsAt, createdBy: p(m.createdBy), createdAt: m.createdAt, tz: m.tz,
    options: m.options.map((o) => ({ ...o, yes: Object.entries(m.answers).filter(([, ids]) => ids.includes(o.id)).map(([uid]) => p(uid)) })),
    answered: Object.keys(m.answers).filter((id) => people.some((x) => x.id === id)),
    calendarSynced: m.calendarSynced,
  };
}

const rnd = (n: number, set = "abcdefghijkmnopqrstuvwxyz") => Array.from({ length: n }, () => set[Math.floor(Math.random() * set.length)]).join("");
function fakeSync(m: DemoMeeting, slug: string): string | null {
  const c = cals();
  let warning: string | null = null;
  if (m.provider === "google_meet" && c.google) m.joinUrl = `https://meet.google.com/${rnd(3)}-${rnd(4)}-${rnd(3)}`;
  else if (m.provider === "teams" && c.microsoft) m.joinUrl = `https://teams.microsoft.com/l/meetup-join/demo-${rnd(12)}`;
  else if (m.provider === "zoom" && c.zoom) m.joinUrl = `https://zoom.us/j/${rnd(10, "0123456789")}`;
  else if (m.provider !== "link" && m.provider !== "jitsi") warning = `${m.provider === "zoom" ? "zoom" : m.provider === "teams" ? "microsoft" : "google"} isn't connected, so the team got a free jitsi link instead.`;
  if (!m.joinUrl) m.joinUrl = jitsiUrl(slug);
  m.calendarSynced = m.provider === "teams" && c.microsoft ? "microsoft" : c.google ? "google" : c.microsoft ? "microsoft" : null;
  return warning;
}

function confirm(m: DemoMeeting, optionId: string) {
  const o = m.options.find((x) => x.id === optionId);
  if (!o || m.status !== "polling") return { ok: false as const };
  const idea = ideaOf(m.ideaId)!;
  m.status = "confirmed";
  m.startsAt = o.startsAt;
  const warning = fakeSync(m, idea.slug);
  const when = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: m.tz }).format(new Date(o.startsAt)).toLowerCase();
  store.messages.push({ id: `m${Date.now()}`, ideaId: m.ideaId, user: null, body: setMessage(m.title, when, m.joinUrl, isFirstCall(m, list().filter((x) => x.ideaId === m.ideaId))), createdAt: new Date().toISOString() });
  store.notifications.unshift({ id: `n${Date.now()}${Math.random()}`, kind: "system", title: `${m.title} is set`, body: when, href: `/projects/${idea.slug}/meetings/${m.id}`, read: false, createdAt: new Date().toISOString() });
  return { ok: true as const, warning };
}

const canManage = (m: DemoMeeting) => m.createdBy === viewerId() || ideaOf(m.ideaId)?.owner.id === viewerId();

export const demoMeetings: MeetingsSource = {
  async meetings(ideaId) {
    return list().filter((m) => m.ideaId === ideaId).map(view);
  },
  async meeting(id) {
    const m = list().find((x) => x.id === id);
    return m ? view(m) : null;
  },
  async createMeeting(input) {
    const opts = [...new Set(input.options)].sort().map((startsAt, i) => ({ id: `op${Date.now()}-${i}`, startsAt }));
    const m: DemoMeeting = {
      id: `mt${Date.now()}`, ideaId: input.ideaId, title: input.title, note: input.note, durationMin: input.durationMin, provider: input.provider,
      joinUrl: input.provider === "link" && isSafeUrl(input.link) ? input.link : null, status: "polling", startsAt: null,
      createdBy: viewerId(), createdAt: new Date().toISOString(), tz: input.tz, options: opts, answers: { [viewerId()]: opts.map((o) => o.id) },
      calendarSynced: null, external: {},
    };
    list().unshift(m);
    if (opts.length === 1) {
      const r = confirm(m, opts[0].id);
      return { id: m.id, confirmed: true, warning: r.ok ? r.warning : null };
    }
    return { id: m.id, confirmed: false };
  },
  async answerMeeting(id, optionIds) {
    const m = list().find((x) => x.id === id);
    if (!m || m.status !== "polling") return { confirmed: false };
    m.answers[viewerId()] = optionIds.filter((o) => m.options.some((x) => x.id === o));
    const v = view(m);
    const pick = autoPick(v.options, membersOf(m.ideaId).map((p) => p.id), v.answered);
    if (!pick) return { confirmed: false };
    const r = confirm(m, pick.id);
    return { confirmed: r.ok, warning: r.ok ? r.warning : null };
  },
  async confirmMeeting(id, optionId) {
    const m = list().find((x) => x.id === id);
    if (!m || !canManage(m)) return { ok: false };
    return confirm(m, optionId);
  },
  async cancelMeeting(id) {
    const m = list().find((x) => x.id === id);
    if (m && canManage(m)) m.status = "canceled";
  },

  async calendarConnections() {
    return Object.entries(cals()).map(([account, email]) => ({ account: account as CalendarAccount, email: email ?? null }));
  },
  async saveCalendarConnection(account, tokens) {
    cals()[account] = tokens.email ?? "marta@example.com";
  },
  async disconnectCalendar(account) {
    delete cals()[account];
  },
  async calendarFeedToken() {
    return (s.feedToken ??= "demo-feed-marta");
  },
  async feedMeetings(token) {
    if (token !== (s.feedToken ??= "demo-feed-marta")) return null;
    const mine = new Set(store.ideas.filter((i) => i.members.some((m) => m.user.id === viewerId())).map((i) => i.id));
    return list().filter((m) => mine.has(m.ideaId)).map((m) => ({ ...view(m), projectTitle: ideaOf(m.ideaId)!.title, slug: ideaOf(m.ideaId)!.slug }));
  },
};
