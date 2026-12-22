import { notFound } from "next/navigation";
import { db } from "@/lib/data";
import { isPaused, phaseOf, projectWeek } from "@/lib/season";

/** Shared loader for every project screen: idea + viewer + week + tasks; 404s for non-members. */
export async function loadProject(slug: string) {
  const [idea, viewer] = await Promise.all([db.getIdea(slug), db.viewer()]);
  if (!idea || !idea.members.some((m) => m.user.id === viewer!.id)) notFound();
  const tasks = await db.tasks(idea.id);
  const week = Math.max(1, projectWeek(idea));
  return {
    idea, viewer: viewer!, week, tasks,
    leader: idea.owner.id === viewer!.id,
    phase: phaseOf(week, idea.season),
    paused: isPaused(idea),
  };
}
