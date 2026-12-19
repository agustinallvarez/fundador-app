import type { Season } from "./types";

/** Current week (1..weeks) of a season, 0 before kickoff. */
export function seasonWeek(s: Season | null, now = new Date()): number {
  if (!s) return 0;
  const days = Math.floor((now.getTime() - new Date(s.startsOn).getTime()) / 864e5);
  if (days < 0) return 0;
  return Math.min(s.weeks, Math.floor(days / 7) + 1);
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
