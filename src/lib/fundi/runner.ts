import "server-only";
import { teamAllowsAi } from "../ai-consent";
import { fundiLevel } from "../plans";
import { hasKey, sayBetter } from "./ai";
import { cheers, draftWeekTasks, fundiWeek, followUps, isoDate, planEvent, recapEvent } from "./engine";
import { fundiDb } from "./store";
import type { FundiProject, NewFundiEvent } from "./types";

export type TickJob = "daily" | "friday";

/** The team-wide level: the leader's plan powers the full pm, otherwise only personal reminders. */
export const teamLevel = (p: FundiProject) => (fundiLevel(p.leader.plan) === "full" ? "full" : "basic");

/**
 * One pass of fundi over every active project. Safe to re-run: events are deduped.
 *  daily (07:00 UTC): monday plan on mondays, reminders, follow-ups, slip options, cheers
 *  friday (17:00 UTC): recap + check-in prompt
 */
export async function runTick(job: TickJob, now = new Date(), opts: { projects?: FundiProject[]; forceMonday?: boolean } = {}) {
  const list = opts.projects ?? (await fundiDb.projectsForTick());
  const report = { projects: list.length, events: 0 };
  for (const p of list) {
    const week = fundiWeek(p.idea, now);
    const level = teamLevel(p);
    const events: NewFundiEvent[] = [];
    if (job === "daily") {
      if ((now.getUTCDay() === 1 || opts.forceMonday) && level === "full" && p.settings.mondayPlan) {
        const drafted = draftWeekTasks(p, week, isoDate(now));
        events.push(planEvent(p, week, drafted));
      }
      events.push(...followUps(p, now, level));
      if (level === "full") events.push(...cheers(p, week));
    } else {
      if (level === "full" && p.settings.fridayRecap) {
        const e = recapEvent(p, week);
        if (hasKey() && (await teamAllowsAi(p.idea.members.map((m) => m.user.id)))) e.body = await sayBetter(p, week, e.body);
        events.push(e);
      }
      if (p.settings.checkinsInChat) await fundiDb.say(p.idea.id, "friday check-in is open. two minutes: what moved, what's stuck, how heavy was the week?");
    }
    report.events += await fundiDb.addEvents(events);
  }
  return report;
}
