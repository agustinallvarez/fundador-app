import "server-only";
import { SITE_URL } from "../env";
import { endOf } from "./rules";
import type { CalendarAccount } from "./types";

// OAuth + "create the event" for google: a Google Calendar event with a Meet link,
// and Google emails the invite to every attendee. Turns on when GOOGLE_CLIENT_ID + SECRET are set.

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
  const form = { ...body, client_id: c.id!, client_secret: c.secret! };
  const res = await fetch(c.token, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(form) });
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
    email = (await api("https://openidconnect.googleapis.com/v1/userinfo", t.accessToken)).email ?? null;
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
  /** set when the link already exists (jitsi); otherwise google makes a meet link */
  joinUrl: string | null;
  /** ask google to attach a meet call */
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
