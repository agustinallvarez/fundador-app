import "server-only";
import * as P from "./providers";
import { jitsiUrl } from "./rules";
import type { CalendarAccount, Meeting } from "./types";

// When a meeting is confirmed: make the call link and put the event in the organizer's calendar,
// which sends a real invite to everyone on the team (so it shows up in their calendar).
// Nothing here is required: without connected accounts the meeting still gets a jitsi link and every
// member can add it with one tap (google link or the .ics) or through their calendar feed.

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

  // the google calendar event (with a meet link when that's the pick); google sends the invites
  const withCall = m.provider === "google_meet";
  let t: string | null = null;
  try { t = await token(io, "google"); } catch { fail("your google account needs to be connected again."); }
  if (t) {
    if (!withCall && !out.joinUrl) out.joinUrl = jitsiUrl(m.slug);
    try {
      const c = await P.createGoogleEvent(t, { title, description, startsAt: m.startsAt!, durationMin: m.durationMin, attendees, joinUrl: withCall ? null : out.joinUrl, withCall, requestId });
      out.external.google = c.eventId;
      out.joinUrl = c.joinUrl ?? out.joinUrl;
      out.calendarSynced = "google";
    } catch {
      fail("google calendar didn't take the event. everyone can still add it from here.");
    }
  }
  if (withCall && out.calendarSynced !== "google") fail("google isn't connected, so the team got a free jitsi link instead.");
  if (!out.joinUrl) out.joinUrl = jitsiUrl(m.slug);
  return out;
}

export async function cancelExternal(external: Partial<Record<CalendarAccount, string>>, io: SyncIO) {
  if (!external.google) return;
  try {
    const t = await token(io, "google");
    if (t) await P.cancelGoogleEvent(t, external.google);
  } catch { /* the meeting is canceled in fundador either way */ }
}
