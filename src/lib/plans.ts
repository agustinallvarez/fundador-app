import type { Idea, PlanTier } from "./types";
import { demoDayPassed } from "./season";

// Single source of truth for pricing + entitlements (decided 2026-12-18).
// No free plan. 7-day trial on every tier. Founding 100: 3 months builder free,
// then 50% off founder for life.
export const PLANS = {
  builder: {
    tier: "builder" as const,
    price: 9,
    label: "builder",
    blurb: "join teams · fundi basic · check-ins",
    features: ["join up to 3 teams", "fundi basic: your tasks, reminders, check-ins", "friday check-ins", "seals + demo day"],
    canPost: false,
    activeProjects: 3,
    fundi: "basic" as const,
  },
  founder: {
    tier: "founder" as const,
    price: 29,
    label: "founder",
    blurb: "post + lead 10 ideas · full fundi pm",
    features: ["everything in builder", "post and lead up to 10 ideas", "choose who joins", "fundi pm: sets the team's tasks, tracks them, recaps"],
    canPost: true,
    activeProjects: 10,
    fundi: "full" as const,
  },
  studio: {
    tier: "studio" as const,
    price: 99,
    label: "studio",
    blurb: "for people who finished a project · 2 mentorships a month",
    features: ["everything in founder", "2 mentorships a month", "unlimited active ideas", "fundi pm on every team", "studio profile"],
    canPost: true,
    activeProjects: Infinity,
    fundi: "full" as const,
    /** earned: opens only after you finish a project, then it's paid (no free trial) */
    unlock: "finish a project" as const,
  },
} as const;

/** Copy for the locked studio plan, shared by the app and the web. */
export const STUDIO_LOCK = {
  short: "unlocks when you finish a project",
  long: "studio opens once a team you're in makes it to demo day. then it's $99 a month, no free trial.",
} as const;

export const TRIAL_DAYS = 7;
export const VISIBLE_IDEAS_WITHOUT_PLAN = 3;
export const FOUNDING_LIMIT = 100;
export const FOUNDING_PRICE = 14.5;
export const MAX_TEAM_SEATS = 3; // besides the creator

export type PaidTier = keyof typeof PLANS;

export function hasPlan(tier: PlanTier): tier is PaidTier {
  return tier !== "none";
}
export function canJoin(tier: PlanTier) {
  return hasPlan(tier);
}
export function canPost(tier: PlanTier) {
  return hasPlan(tier) && PLANS[tier].canPost;
}
export function activeProjectCap(tier: PlanTier) {
  return hasPlan(tier) ? PLANS[tier].activeProjects : 0;
}
/** Only paid members get fundi; builder gets the basic version. */
export function fundiLevel(tier: PlanTier): "none" | "basic" | "full" {
  return hasPlan(tier) ? PLANS[tier].fundi : "none";
}
/** Projects that count as finished: the team made it to demo day (or shipped). Closed early doesn't count. */
export function finishedProjects<T extends Pick<Idea, "status" | "season">>(projects: T[], now = new Date()): T[] {
  return projects.filter((p) => p.status === "launched" || demoDayPassed(p.season, now));
}
/** Members are equal owners: equity is always 100 / owners. */
export function equityPct(owners: number) {
  return owners > 0 ? Math.round(100 / owners) : 0;
}
