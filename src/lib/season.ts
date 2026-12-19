import type { Idea, Season } from "./types";

// Season calendar (decided 2026-12-18): up to 12 weeks to build, then launch
// weeks and demo day around week 16, live online. Phases follow Figma 06.01:
// kickoff wk 1 · build wk 2–8 · test wk 9–12 · launch wk 13–16.
export const DEMO_DAY_WEEK = 16;
export const MAX_PAUSE_DAYS = 14;

export type Phase = "kickoff" | "build" | "test" | "launch";
export interface PhaseRange { id: Phase; from: number; to: number }

const DAY = 864e5;
const days = (a: string | Date, b: string | Date) => Math.floor((new Date(b).getTime() - new Date(a).getTime()) / DAY);

/** Total weeks of a season, kickoff to demo day. */
export function seasonLength(s: Season | null): number {
  if (!s) return DEMO_DAY_WEEK;
  return s.demoDayWeek ?? Math.max(s.weeks, days(s.startsOn, s.demoDay) >= 0 ? Math.floor(days(s.startsOn, s.demoDay) / 7) + 1 : DEMO_DAY_WEEK);
}

/** kickoff 1 · build 2..weeks-4 · test ..weeks · launch ..demo day week. */
export function phases(s: Season | null): PhaseRange[] {
  const weeks = s?.weeks ?? 12;
  const end = seasonLength(s);
  const testFrom = Math.max(3, weeks - 3);
  return [
    { id: "kickoff", from: 1, to: 1 },
    { id: "build", from: 2, to: testFrom - 1 },
    { id: "test", from: testFrom, to: weeks },
    { id: "launch", from: weeks + 1, to: end },
  ];
}
export function phaseOf(week: number, s: Season | null): Phase {
  return phases(s).find((p) => week >= p.from && week <= p.to)?.id ?? (week < 1 ? "kickoff" : "launch");
}

/** Current week (1..season length) of a season, 0 before kickoff. */
export function seasonWeek(s: Season | null, now = new Date(), pausedDays = 0): number {
  if (!s) return 0;
  const d = days(s.startsOn, now) - pausedDays;
  if (d < 0) return 0;
  return Math.min(seasonLength(s), Math.floor(d / 7) + 1);
}

/**
 * Days the team's clock has actually been stopped. `pausedDays` holds every
 * pause booked this season, including one still running, so the days of a
 * running pause that haven't happened yet are taken off again.
 */
export function pausedDaysOf(idea: Pick<Idea, "pausedUntil" | "pausedDays">, now = new Date()): number {
  const ahead = idea.pausedUntil ? Math.max(0, Math.ceil((new Date(idea.pausedUntil).getTime() - now.getTime()) / DAY)) : 0;
  return Math.max(0, (idea.pausedDays ?? 0) - ahead);
}
export function isPaused(idea: Pick<Idea, "pausedUntil">, now = new Date()) {
  return !!idea.pausedUntil && new Date(idea.pausedUntil) > now;
}

/** A team's own week: the season week minus the days it was paused. */
export function projectWeek(idea: Pick<Idea, "season" | "pausedUntil" | "pausedDays">, now = new Date()): number {
  return seasonWeek(idea.season, now, pausedDaysOf(idea, now));
}

/** Demo day date for a team (a pause moves its slot to the next demo day, see leader tools). */
export function daysToDemoDay(s: Season | null, now = new Date()): number {
  return s ? Math.max(0, days(now, s.demoDay)) : 0;
}
export function seasonStarted(s: Season | null, now = new Date()) {
  return !!s && days(s.startsOn, now) >= 0;
}
export function demoDayPassed(s: Season | null, now = new Date()) {
  return !!s && days(s.demoDay, now) > 0;
}

export const pad = (n: number) => String(n).padStart(2, "0");
export function shortDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" }).toLowerCase();
}
export function ago(iso: string) {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  return d === 1 ? "yesterday" : `${d}d ago`;
}
export function weekday(iso: string | null) {
  return iso ? new Date(iso).toLocaleDateString("en-GB", { weekday: "short" }).toLowerCase() : "";
}
/** Whole days from now until a date, never negative (e.g. "demo day in 40 days"). */
export function daysUntil(iso: string, now = new Date()) {
  return Math.max(0, Math.ceil((new Date(iso).getTime() - now.getTime()) / 864e5));
}

/** "week 03 / 12" while building, "launch · week 14 / 16" after. */
export function weekLabel(week: number, s: Season | null) {
  const build = s?.weeks ?? 12;
  return week <= build ? `week ${pad(week)} / ${pad(build)}` : `launch · week ${pad(week)} / ${pad(seasonLength(s))}`;
}

/** Whole hours from now until `iso` (0 if past). */
export function hoursUntil(iso: string, now = new Date()) {
  return Math.max(0, Math.round((new Date(iso).getTime() - now.getTime()) / 36e5));
}
/** Short date `weeks` from now, e.g. "29 dec". */
export function inWeeks(weeks: number, now = new Date()) {
  return shortDate(new Date(now.getTime() + weeks * 7 * DAY).toISOString());
}
