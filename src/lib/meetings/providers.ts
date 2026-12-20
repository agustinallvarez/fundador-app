import "server-only";
import { SITE_URL } from "../env";
import { endOf } from "./rules";
import type { CalendarAccount } from "./types";

// OAuth + "create the event" for the three accounts people use most.
// google    → Google Calendar event with a Meet link; Google emails the invite to every attendee.
// microsoft → Outlook / Microsoft 365 event with a Teams link; Outlook sends the invites.
// zoom      → a Zoom meeting (link only; the calendar invite comes from google/outlook if connected, or the .ics).
// Each one only turns on when its client id + secret are set (see .env.example).

export interface Tokens {
  accessToken: string;
  refreshToken: string | null;
  expiresAt: string | null;
  email: string | null;
}

interface Conf {
  id?: string;
  secret?: string;
  authorize: string;
  token: string;
  scope: string;
  extra?: Record<string, string>;
}
const CONF: Record<CalendarAccount, Conf> = {
  google: {
    id: process.env.GOOGLE_CLIENT_ID,
    secret: process.env.GOOGLE_CLIENT_SECRET,
    authorize: "https://accounts.google.com/o/oauth2/v2/auth",
    token: "https://oauth2.googleapis.com/token",
    scope: "openid email https://www.googleapis.com/auth/calendar.events",
    extra: { access_type: "offline", prompt: "consent", include_granted_scopes: "true" },
  },
  microsoft: {
    id: process.env.MICROSOFT_CLIENT_ID,
    secret: process.env.MICROSOFT_CLIENT_SECRET,
    authorize: "https://login.microsoftonline.com/common/oauth2/v2.0/authorize",
    token: "https://login.microsoftonline.com/common/oauth2/v2.0/token",
    scope: "offline_access openid email User.Read Calendars.ReadWrite",
    extra: { response_mode: "query", prompt: "select_account" },
  },
  zoom: {
    id: process.env.ZOOM_CLIENT_ID,
    secret: process.env.ZOOM_CLIENT_SECRET,
    authorize: "https://zoom.us/oauth/authorize",
    token: "https://zoom.us/oauth/token",
    scope: "",
  },
};

export const redirectUri = (a: CalendarAccount) => `${SITE_URL}/api/calendar/callback/${a}`;
export const accountReady = (a: CalendarAccount) => !!CONF[a].id && !!CONF[a].secret;

export function authorizeUrl(a: CalendarAccount, state: string) {
  const c = CONF[a];
  const p = new URLSearchParams({ client_id: c.id!, redirect_uri: redirectUri(a), response_type: "code", state, ...(c.scope ? { scope: c.scope } : {}), ...c.extra });
  return `${c.authorize}?${p}`;
}

async function tokenCall(a: CalendarAccount, body: Record<string, string>) {
  const c = CONF[a];
  const headers: Record<string, string> = { "content-type": "application/x-www-form-urlencoded" };
  const form: Record<string, string> = { ...body };
  if (a === "zoom") headers.authorization = `Basic ${btoa(`${c.id}:${c.secret}`)}`;
  else Object.assign(form, { client_id: c.id!, client_secret: c.secret! }, a === "microsoft" ? { scope: c.scope } : {});
  const res = await fetch(c.token, { method: "POST", headers, body: new URLSearchParams(form) });
  const json = (await res.json()) as Record<string, unknown>;
  if (!res.ok || typeof json.access_token !== "string") throw new Error(`${a} token: ${res.status} ${String(json.error_description ?? json.error ?? json.reason ?? "")}`);
  return {
    accessToken: json.access_token,
    refreshToken: typeof json.refresh_token === "string" ? json.refresh_token : null,
    expiresAt: typeof json.expires_in === "number" ? new Date(Date.now() + (json.expires_in - 60) * 1000).toISOString() : null,
  };
}

async function api(url: string, token: string, init: RequestInit = {}) {
  const res = await fetch(url, { ...init, headers: { authorization: `Bearer ${token}`, "content-type": "application/json", ...(init.headers ?? {}) } });
  const text = await res.text();
  if (!res.ok) throw new Error(`${new URL(url).host} ${res.status}: ${text.slice(0, 300)}`);
  return (text ? JSON.parse(text) : {}) as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
}

export async function exchangeCode(a: CalendarAccount, code: string): Promise<Tokens> {
  const t = await tokenCall(a, { grant_type: "authorization_code", code, redirect_uri: redirectUri(a) });
  let email: string | null = null;
  try {
    if (a === "google") email = (await api("https://openidconnect.googleapis.com/v1/userinfo", t.accessToken)).email ?? null;
    if (a === "microsoft") { const me = await api("https://graph.microsoft.com/v1.0/me", t.accessToken); email = me.mail ?? me.userPrincipalName ?? null; }
    if (a === "zoom") email = (await api("https://api.zoom.us/v2/users/me", t.accessToken)).email ?? null;
  } catch { /* the email is only a label */ }
  return { ...t, email };
}

/** Returns fresh tokens (and whether they changed, so the caller can save them). */
export async function fresh(a: CalendarAccount, t: Tokens): Promise<{ tokens: Tokens; changed: boolean }> {
  if (!t.expiresAt || new Date(t.expiresAt).getTime() > Date.now() + 30_000 || !t.refreshToken) return { tokens: t, changed: false };
  const n = await tokenCall(a, { grant_type: "refresh_token", refresh_token: t.refreshToken });
  return { tokens: { ...t, ...n, refreshToken: n.refreshToken ?? t.refreshToken }, changed: true };
}

export interface EventInput {
  title: string;
  description: string;
  startsAt: string;
  durationMin: number;
  attendees: string[];
  /** set when the link already exists (zoom / jitsi / own link); otherwise the provider makes one */
  joinUrl: string | null;
  /** ask google / microsoft to attach their own call (meet / teams) */
  withCall: boolean;
  requestId: string;
}
export interface Created {
  eventId: string;
  joinUrl: string | null;
}

export async function createGoogleEvent(token: string, e: EventInput): Promise<Created> {
  const body = {
    summary: e.title,
    description: e.description,
    start: { dateTime: e.startsAt },
    end: { dateTime: endOf(e.startsAt, e.durationMin) },
    attendees: e.attendees.map((email) => ({ email })),
    ...(e.joinUrl ? { location: e.joinUrl } : {}),
    ...(e.withCall ? { conferenceData: { createRequest: { requestId: e.requestId, conferenceSolutionKey: { type: "hangoutsMeet" } } } } : {}),
    reminders: { useDefault: true },
  };
  const r = await api("https://www.googleapis.com/calendar/v3/calendars/primary/events?conferenceDataVersion=1&sendUpdates=all", token, { method: "POST", body: JSON.stringify(body) });
  const meet = r.hangoutLink ?? r.conferenceData?.entryPoints?.find((p: { entryPointType: string }) => p.entryPointType === "video")?.uri ?? null;
  return { eventId: r.id, joinUrl: e.withCall ? meet : e.joinUrl };
}

export async function cancelGoogleEvent(token: string, eventId: string) {
  await api(`https://www.googleapis.com/calendar/v3/calendars/primary/events/${encodeURIComponent(eventId)}?sendUpdates=all`, token, { method: "DELETE" });
}

const graphTime = (iso: string) => ({ dateTime: iso.slice(0, 19), timeZone: "UTC" });
export async function createOutlookEvent(token: string, e: EventInput): Promise<Created> {
  const body = {
    subject: e.title,
    body: { contentType: "text", content: e.description },
    start: graphTime(e.startsAt),
    end: graphTime(endOf(e.startsAt, e.durationMin)),
    attendees: e.attendees.map((address) => ({ emailAddress: { address }, type: "required" })),
    ...(e.joinUrl ? { location: { displayName: e.joinUrl } } : {}),
    // work / school accounts get a teams link; personal outlook.com accounts get their default (skype/teams) one
    ...(e.withCall ? { isOnlineMeeting: true, onlineMeetingProvider: "teamsForBusiness" } : {}),
    transactionId: e.requestId,
  };
  let r: Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
  try {
    r = await api("https://graph.microsoft.com/v1.0/me/events", token, { method: "POST", body: JSON.stringify(body) });
  } catch (err) {
    if (!e.withCall) throw err;
    // personal accounts can't do teamsForBusiness: let outlook pick the account's own online meeting
    const { onlineMeetingProvider: _drop, ...rest } = body as typeof body & { onlineMeetingProvider?: string }; // eslint-disable-line @typescript-eslint/no-unused-vars
    r = await api("https://graph.microsoft.com/v1.0/me/events", token, { method: "POST", body: JSON.stringify({ ...rest, transactionId: `${e.requestId}-2` }) });
  }
  return { eventId: r.id, joinUrl: e.withCall ? r.onlineMeeting?.joinUrl ?? r.onlineMeetingUrl ?? null : e.joinUrl };
}

export async function cancelOutlookEvent(token: string, eventId: string) {
  await api(`https://graph.microsoft.com/v1.0/me/events/${encodeURIComponent(eventId)}/cancel`, token, { method: "POST", body: JSON.stringify({ comment: "canceled in fundador" }) });
}

export async function createZoomMeeting(token: string, e: Pick<EventInput, "title" | "description" | "startsAt" | "durationMin">): Promise<Created> {
  const r = await api("https://api.zoom.us/v2/users/me/meetings", token, {
    method: "POST",
    body: JSON.stringify({
      topic: e.title, type: 2, start_time: e.startsAt.replace(/\.\d{3}Z$/, "Z"), duration: e.durationMin, timezone: "UTC", agenda: e.description.slice(0, 1900),
      settings: { join_before_host: true, waiting_room: false },
    }),
  });
  return { eventId: String(r.id), joinUrl: r.join_url ?? null };
}

export async function cancelZoomMeeting(token: string, id: string) {
  await api(`https://api.zoom.us/v2/meetings/${encodeURIComponent(id)}`, token, { method: "DELETE" });
}
