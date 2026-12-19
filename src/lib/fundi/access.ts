import { fundiLevel } from "../plans";
import type { PlanTier } from "../types";
import type { FundiLevel, Person } from "./types";

/**
 * Fundi comes with the project (Figma 18.01): the leader's plan powers the full pm
 * for the whole team. A member on builder gets fundi basic for their own tasks.
 *  - leader on founder/studio → full for everyone in that project
 *  - leader's plan ended → paused (each paying member keeps basic)
 *  - no leader full plan, viewer on builder → basic
 *  - viewer without a plan → none (paywall)
 */
export function projectFundi(leader: Person & { plan: PlanTier }, viewerPlan: PlanTier): { level: FundiLevel; via: string | null } {
  const viewer = fundiLevel(viewerPlan);
  if (viewer === "none") return { level: "none", via: null };
  if (fundiLevel(leader.plan) === "full") return { level: "full", via: `${leader.name.split(" ")[0]}'s ${leader.plan} plan` };
  return { level: leader.plan === "none" ? "paused" : "basic", via: null };
}

/**
 * What each level may do. Fundi v1 is a project manager, not a chat: it collects what the
 * team wants to build, sets the main tasks, tracks them and keeps the team going. It does
 * not answer open questions (maybe v2), so there is no per-plan question limit.
 *  full  = the team pm: 12-week plan, monday plan for everyone, follow-ups, slip options, recap, cheers
 *  basic = your own tasks: reminders, follow-ups, check-ins
 */
export const CAPS = {
  full: { teamPlan: true, slipOptions: true, recap: true, cheers: true, applyChanges: true, roadmap: true },
  basic: { teamPlan: false, slipOptions: false, recap: false, cheers: false, applyChanges: false, roadmap: false },
  paused: { teamPlan: false, slipOptions: false, recap: false, cheers: false, applyChanges: false, roadmap: false },
  none: { teamPlan: false, slipOptions: false, recap: false, cheers: false, applyChanges: false, roadmap: false },
} as const satisfies Record<FundiLevel, unknown>;

/** The onboarding interview (drafting the 12-week plan for your own idea) is founder+. */
export const canInterview = (plan: PlanTier) => fundiLevel(plan) === "full";
