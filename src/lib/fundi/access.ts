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

/** What each level may do. Basic is deliberately small: your tasks, check-ins, reminders. */
export const CAPS = {
  full: { teamPlan: true, slipOptions: true, recap: true, ask: true, asksPerWeek: Infinity, applyChanges: true, roadmap: true },
  basic: { teamPlan: false, slipOptions: false, recap: false, ask: true, asksPerWeek: 10, applyChanges: false, roadmap: false },
  paused: { teamPlan: false, slipOptions: false, recap: false, ask: true, asksPerWeek: 10, applyChanges: false, roadmap: false },
  none: { teamPlan: false, slipOptions: false, recap: false, ask: false, asksPerWeek: 0, applyChanges: false, roadmap: false },
} as const satisfies Record<FundiLevel, unknown>;

/** The onboarding interview (drafting the 12-week plan for your own idea) is founder+. */
export const canInterview = (plan: PlanTier) => fundiLevel(plan) === "full";
