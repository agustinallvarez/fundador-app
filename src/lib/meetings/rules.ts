import type { Meeting, MeetingOption } from "./types";

/** Options ranked: most people first, then earliest. `everyone` = all members can make it. */
export function rank(m: Pick<Meeting, "options">, memberCount: number) {
  return [...m.options]
    .filter((o) => new Date(o.startsAt).getTime() > Date.now())
    .sort((a, b) => b.yes.length - a.yes.length || a.startsAt.localeCompare(b.startsAt))
    .map((o) => ({ ...o, everyone: o.yes.length >= memberCount }));
}

/** The slot that gets picked on its own: once everyone answered, the earliest time that works for all. */
export function autoPick(options: MeetingOption[], memberIds: string[], answered: string[]): MeetingOption | null {
  if (!memberIds.every((id) => answered.includes(id))) return null;
  const fits = options
    .filter((o) => new Date(o.startsAt).getTime() > Date.now() && memberIds.every((id) => o.yes.some((p) => p.id === id)))
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  return fits[0] ?? null;
}

export const endOf = (startsAt: string, durationMin: number) => new Date(new Date(startsAt).getTime() + durationMin * 60_000).toISOString();

/** A jitsi room nobody can guess; works instantly, no account for anyone. */
export function jitsiUrl(slug: string) {
  const rand = Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => b.toString(36).padStart(2, "0")).join("").slice(0, 10);
  return `https://meet.jit.si/fundador-${slug.replace(/[^a-z0-9]/gi, "").slice(0, 20)}-${rand}`;
}

export function isSafeUrl(u: string | null | undefined): u is string {
  if (!u) return false;
  try {
    return new URL(u).protocol === "https:";
  } catch {
    return false;
  }
}

/** Where to return after connecting an account (same-site paths only). */
export function safeBack(v: string | null | undefined) {
  return v && v.startsWith("/") && !v.startsWith("//") ? v : "/settings?s=calendars";
}
export function withParam(path: string, k: string, v: string) {
  return `${path}${path.includes("?") ? "&" : "?"}${k}=${encodeURIComponent(v)}`;
}

/** Fundi's talking points for a team's first call. Same for every project on purpose (works for any idea). */
export const FIRST_CALL_POINTS = [
  "intros: who you are, your skill, and how many hours a week you can really give",
  "the idea in one sentence: who it's for and which problem it solves",
  "what “done” looks like on demo day: the one thing you'll show live",
  "who owns what (design, dev, growth…) and how you decide when you disagree",
  "how you work: when you meet, the friday check-in, where you talk",
  "this week: 1 or 2 first tasks each. tell fundi after the call and it turns them into the plan",
];

/** A team's first call = no other confirmed meeting before this one. */
export function isFirstCall(m: { id: string; startsAt: string | null; createdAt: string }, all: { id: string; status: string; startsAt: string | null; createdAt: string }[]) {
  const key = m.startsAt ?? m.createdAt;
  return !all.some((x) => x.id !== m.id && x.status === "confirmed" && (x.startsAt ?? x.createdAt) < key);
}

/** What fundi posts in the team chat when a time is set. The "join:" line becomes a button in the chat. */
export function setMessage(title: string, when: string, joinUrl: string | null, firstCall: boolean) {
  return [
    `${title} is set for ${when}. it's in meetings, with add-to-calendar.`,
    joinUrl ? `join: ${joinUrl}` : null,
    firstCall ? `your first call. talk about:\n${FIRST_CALL_POINTS.map((p, i) => `${i + 1}. ${p}`).join("\n")}` : null,
  ].filter(Boolean).join("\n\n");
}
