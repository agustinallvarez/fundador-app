import { cookies } from "next/headers";

// Notification preferences (Figma 19.04). Kept in a cookie for now so the screen works in demo
// and live mode; the inbox + notifications module moves this to a profiles column when it ships fan-out.
export const PREFS = [
  { key: "monday_plan", title: "monday plan", hint: "8:00, every monday", on: true },
  { key: "joins", title: "someone joined or left", hint: "your projects", on: true },
  { key: "slips", title: "something slipped", hint: "only tasks that block others", on: true },
  { key: "recap", title: "friday recap", hint: "17:00", on: true },
  { key: "demo_day", title: "demo day reminders", hint: "1 week, 1 day, 1 hour", on: true },
  { key: "new_ideas", title: "new ideas that fit", hint: "max 1 a week", on: false },
  { key: "digest", title: "email digest", hint: "weekly summary of all your teams", on: true },
] as const;
export type PrefKey = (typeof PREFS)[number]["key"];
export const PREFS_COOKIE = "fundador_prefs";

export async function readPrefs(): Promise<Record<PrefKey, boolean>> {
  let saved: Partial<Record<PrefKey, boolean>> = {};
  try { saved = JSON.parse((await cookies()).get(PREFS_COOKIE)?.value ?? "{}"); } catch { /* bad cookie: defaults */ }
  return Object.fromEntries(PREFS.map((p) => [p.key, saved[p.key] ?? p.on])) as Record<PrefKey, boolean>;
}
