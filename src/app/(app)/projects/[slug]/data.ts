import { notFound } from "next/navigation";
import { db } from "@/lib/data";
import { seasonWeek } from "@/lib/season";

/** Shared loader for every project screen: idea + viewer + week + tasks; 404s for non-members. */
export async function loadProject(slug: string) {
  const [idea, viewer] = await Promise.all([db.getIdea(slug), db.viewer()]);
  if (!idea || !idea.members.some((m) => m.user.id === viewer!.id)) notFound();
  const tasks = await db.tasks(idea.id);
  return { idea, viewer: viewer!, week: Math.max(1, seasonWeek(idea.season)), tasks };
}
