import "server-only";
import * as P from "./providers";
import { jitsiUrl } from "./rules";
import type { CalendarAccount, Meeting } from "./types";

// When a meeting is confirmed: make the call link and put the event in the organizer's calendar,
// which sends a real invite to everyone on the team (so it shows up in their google / outlook / apple calendar).
// Nothing here is required: without connected accounts the meeting still gets a jitsi link and every
// member can add it with one tap (google / outlook links or the .ics) or through their calendar feed.

export interface SyncIO {
  tokens(account: CalendarAccount): Promise<P.Tokens | null>;
  saveTokens(account: CalendarAccount, t: P.Tokens): Promise<void>;
}
export interface SyncResult {
  joinUrl: string | null;
  external: Partial<Record<CalendarAccount, string>>; // event / meeting ids, to cancel later
  calendarSynced: CalendarAccount | null;
  /** what went wrong, in plain words, if a connected account failed (the meeting is still confirmed) */
  warning: string | null;
}

async function token(io: SyncIO, a: CalendarAccount) {
  const t = await io.tokens(a);
  if (!t || !P.accountReady(a)) return null;
  const { tokens, changed } = await P.fresh(a, t);
  if (changed) await io.saveTokens(a, tokens);
  return tokens.accessToken;
}

export async function syncConfirmed(m: Meeting & { slug: string; projectTitle: string; projectUrl: string }, attendees: string[], io: SyncIO): Promise<SyncResult> {
  const out: SyncResult = { joinUrl: m.joinUrl, external: {}, calendarSynced: null, warning: null };
  const description = [m.note, `${m.projectTitle} on fundador: ${m.projectUrl}`].filter(Boolean).join("\n\n");
  const title = `${m.title} · ${m.projectTitle}`;
  const requestId = `fundador-${m.id}`;
  const fail = (what: string) => (out.warning = out.warning ?? what);

  // 1 · zoom makes its own link first
  if (m.provider === "zoom") {
    try {
      const t = await token(io, "zoom");
      if (t) {
        const z = await P.createZoomMeeting(t, { title, description, startsAt: m.startsAt!, durationMin: m.durationMin });
        out.joinUrl = z.joinUrl;
        out.external.zoom = z.eventId;
      } else fail("zoom isn't connected, so the team got a free jitsi link instead.");
    } catch {
      fail("zoom didn't answer, so the team got a free jitsi link instead.");
    }
  }

  // 2 · the calendar event (with meet / teams when that's the pick)
  const order: CalendarAccount[] = m.provider === "teams" ? ["microsoft", "google"] : ["google", "microsoft"];
  for (const a of order) {
    const withCall = (a === "google" && m.provider === "google_meet") || (a === "microsoft" && m.provider === "teams");
    let t: string | null = null;
    try { t = await token(io, a); } catch { fail(`your ${a} account needs to be connected again.`); }
    if (!t) continue;
    if (!withCall && !out.joinUrl) out.joinUrl = jitsiUrl(m.slug);
    try {
      const input = { title, description, startsAt: m.startsAt!, durationMin: m.durationMin, attendees, joinUrl: withCall ? null : out.joinUrl, withCall, requestId };
      const c = a === "google" ? await P.createGoogleEvent(t, input) : await P.createOutlookEvent(t, input);
      out.external[a] = c.eventId;
      out.joinUrl = c.joinUrl ?? out.joinUrl;
      out.calendarSynced = a;
      break;
    } catch {
      fail(`${a === "google" ? "google calendar" : "outlook"} didn't take the event. everyone can still add it from here.`);
    }
  }

  if ((m.provider === "google_meet" || m.provider === "teams") && out.calendarSynced !== (m.provider === "teams" ? "microsoft" : "google")) {
    fail(`${m.provider === "teams" ? "microsoft" : "google"} isn't connected, so the team got a free jitsi link instead.`);
  }
  if (!out.joinUrl) out.joinUrl = jitsiUrl(m.slug);
  return out;
}

export async function cancelExternal(external: Partial<Record<CalendarAccount, string>>, io: SyncIO) {
  const jobs: Promise<unknown>[] = [];
  for (const [a, id] of Object.entries(external) as [CalendarAccount, string][]) {
    jobs.push((async () => {
      const t = await token(io, a);
      if (!t) return;
      if (a === "google") await P.cancelGoogleEvent(t, id);
      if (a === "microsoft") await P.cancelOutlookEvent(t, id);
      if (a === "zoom") await P.cancelZoomMeeting(t, id);
    })().catch(() => undefined));
  }
  await Promise.all(jobs);
}
