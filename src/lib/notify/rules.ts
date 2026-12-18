import type { FundiKind, Notification, NotificationKind } from "../types";
import type { NotificationPrefs, PrefToggle } from "./types";

// Single source of truth for "who hears about what, and how".
// Inbox: everything. Push: only what a person or a deadline is waiting on. Email: invites now, the rest in the digest.

export type InboxGroup = "needs_you" | "fundi" | "season";

export function groupOf(n: Pick<Notification, "kind">): InboxGroup {
  if (["join", "spot_filled", "mention", "task_late", "task_due", "checkin", "member_left"].includes(n.kind)) return "needs_you";
  if (n.kind === "fundi") return "fundi";
  return "season";
}

/** Which switch in settings controls a notification. null = can't be turned off. */
export function prefFor(kind: NotificationKind, fundiKind?: FundiKind | null): PrefToggle | null {
  switch (kind) {
    case "join": case "spot_filled": case "member_left": return "joins";
    case "task_late": return "slipped";
    case "checkin": return "fridayRecap";
    case "demo_day": case "wave_open": return "demoDay";
    case "new_idea": return "newIdeas";
    case "fundi":
      if (fundiKind === "plan") return "mondayPlan";
      if (fundiKind === "slip") return "slipped";
      if (fundiKind === "recap") return "fridayRecap";
      return null; // follow-ups + nudges: snooze only
    default: return null; // mentions, seals, badges, system
  }
}

/** Seals and badges are shown in-app on open, never pushed. */
const NEVER_PUSH: NotificationKind[] = ["seal", "badge", "system", "new_idea"];
const EMAIL_NOW: NotificationKind[] = ["wave_open"];

function minutes(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + (m || 0);
}

/** Quiet hours: nothing but people waiting on you (joins + mentions). */
export function inQuietHours(prefs: NotificationPrefs, now = new Date()) {
  if (!prefs.quietOn) return false;
  const local = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: prefs.tz || "UTC" }).format(now);
  const t = minutes(local);
  const from = minutes(prefs.quietFrom);
  const to = minutes(prefs.quietTo);
  return from <= to ? t >= from && t < to : t >= from || t < to;
}

export function shouldPush(n: Pick<Notification, "kind" | "fundiKind">, prefs: NotificationPrefs, now = new Date()) {
  if (NEVER_PUSH.includes(n.kind)) return false;
  const pref = prefFor(n.kind, n.fundiKind);
  if (pref && !prefs[pref]) return false;
  if (inQuietHours(prefs, now) && !["join", "spot_filled", "mention"].includes(n.kind)) return false;
  return true;
}

export function shouldEmailNow(n: Pick<Notification, "kind">) {
  return EMAIL_NOW.includes(n.kind);
}

/** Lock-screen copy (Figma 17.03): "fundi · now" / "fundador · 2h ago" as the small line. */
export function pushPayload(n: Pick<Notification, "kind" | "title" | "body" | "href" | "id">) {
  return {
    title: n.title,
    body: n.body ?? "",
    url: n.href ? `/inbox/open/${n.id}` : "/inbox",
    tag: n.kind === "fundi" ? "fundi" : n.id,
    from: n.kind === "fundi" ? "fundi" : "fundador",
  };
}
