// Pure rules for the projects module. Mirrored in supabase/migrations/0002_projects.sql.
import type { NextChoice, Ballot } from "./types";

export const VESTING_WEEKS = 12; // a part vests week by week over the 12 build weeks
export const MAX_PAUSE_WEEKS = 2;
export const APPLICANT_DAYS = 3; // leader answers within 3 days or the spot stays open
export const VOTE_HOURS = 48;
export const SLOT_MINUTES = 5;
export const SLOTS_CHANGEABLE_UNTIL_WEEK = 14;
export const SEASON_OPENS_AT = 100; // members in before season i opens
export const WAVE_SIZE = 30; // then waves of 20–30 a week

const round1 = (n: number) => Math.round(n * 10) / 10;

/** Equal parts: owners split what departed members didn't vest. */
export function splitEquity(owners: number, departedVested: number[] = []) {
  if (owners <= 0) return 0;
  const kept = departedVested.reduce((a, b) => a + b, 0);
  return round1((100 - kept) / owners);
}

/** Weeks vested since joining (whole weeks, capped at VESTING_WEEKS). */
export function vestedWeeks(joinedAt: string, leftAt: Date = new Date(), pausedDays = 0) {
  const d = Math.floor((leftAt.getTime() - new Date(joinedAt).getTime()) / 864e5) - pausedDays;
  return Math.max(0, Math.min(VESTING_WEEKS, Math.floor(d / 7)));
}

/** What a removed member keeps and what everyone else holds after. */
export function removePreview(currentPct: number, weeks: number, ownersBefore: number, departedVested: number[] = []) {
  const vestedPct = round1((currentPct * weeks) / VESTING_WEEKS);
  const ownersAfter = ownersBefore - 1;
  return { vestedWeeks: weeks, vestedPct, ownersAfter, eachAfter: splitEquity(ownersAfter, [...departedVested, vestedPct]) };
}

/** Majority of owners wins. Ties go to keep building. */
export function tally(choice: NextChoice, ballots: Ballot[], closed: boolean): "pending" | "passed" | "failed" {
  const yes = ballots.filter((b) => b.vote === "yes").length;
  const no = ballots.filter((b) => b.vote === "no").length;
  const half = ballots.length / 2;
  if (yes > half) return "passed";
  if (no > half) return "failed";
  if (!closed && yes + no < ballots.length) return "pending";
  if (yes === no) return choice === "keep" ? "passed" : "failed";
  return yes > no ? "passed" : "failed";
}

/** Rough fit for an open spot: skill match, hours, city. */
export function fitScore(opts: { skillMatch: boolean; hoursOk: boolean; sameCity: boolean; projectsDone: number }) {
  let s = opts.skillMatch ? 62 : 20;
  if (opts.hoursOk) s += 14;
  if (opts.sameCity) s += 10;
  s += Math.min(8, opts.projectsDone * 3);
  return Math.min(98, s);
}
